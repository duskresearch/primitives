import { clamp, lerp, P as between, phase, smooth, through } from "../../engine/math.mjs";
import { contrast, mix, shade } from "../../engine/color.mjs";
import { bird, moth } from "./parts.mjs";
import { tag, trunk } from "./_camouflage.mjs";

// Four trees near Liverpool, one for each count. Ten moths on each: the share of black ones is the real one, to the nearest moth.
const TREES = [{ year: "1959", share: 0.93, soot: 0.95 }, { year: "1978", share: 0.83, soot: 0.5 }, { year: "1991", share: 0.26, soot: 0.1 }, { year: "1998", share: 0.12, soot: 0 }];
const GAP = 370, SPOTS = [[-84, -226, 0.5], [26, -214, -0.7], [96, -140, 0.95], [-10, -128, -0.35], [-90, -84, 0.95], [66, -28, -0.95], [-38, 20, 0.25], [92, 92, 2.5], [-86, 118, -0.55], [16, 150, 1.7]];
const ORDER = [[1, 4, 7, 9, 0, 6, 3, 2, 8, 5], [9, 0, 4, 6, 2, 7, 5, 3, 1, 8], [4, 1, 7, 0, 9, 6, 2, 8, 3, 5], [2, 4, 1, 7, 0, 9, 6, 8, 3, 5]];
TREES.forEach((t, k) => { t.black = new Set(ORDER[k].slice(0, Math.round(t.share * 10))); });
const PREY = 4, TX = GAP, TRIO = [{ key: "pale", x: -92, rot: 0.35, dark: 0 }, { key: "gray", x: 0, rot: -0.5, dark: 0.55 }, { key: "black", x: 92, rot: 0.6, dark: 1 }];
const LIFE = 4.2, CATCH = 1.7, HELD = [137, 127]; // HELD: from the feet of the bird to the moth in its beak

/** The colors of the coats and the bark. A coat never changes. Only the bark under it does. */
const paints = (look) => { const pale = mix(look.bark, look.cream, 0.6), black = mix(look.soot, look.bark, 0.14), coat = mix(look.cream, pale, 0.68); return { pale, black, light: { ...look, cream: coat, soot: mix(look.soot, look.bark, 0.5), edge: mix(look.bark, look.soot, 0.26) }, night: { ...look, edge: mix(look.edge, look.soot, 0.6) }, tone: (d) => mix(coat, look.soot, d * 0.94) }; };
const ramp = (y) => 1 - smooth(clamp((y + 190) / 380));
/** How far a moth stands out: 1 is no difference at all between its coat and the bark behind it. */
const stands = (P, dark, soot) => contrast(P.tone(dark), mix(P.pale, P.black, soot)), SEEN = 1.75;
// a phone is taller than it is wide, so there the moths sit further apart up the trunk, and are larger
const at = (i, tall) => [SPOTS[i][0], SPOTS[i][1] * (tall ? 2 : 1)], size = (tall) => (tall ? 108 : 88);

/** The hunt on the last screen: where the bird is, and which moth it has. It ends on a branch in sight, with the moth in its beak. */
function hunt(s, { since, look, tall }) {
  const t = since?.hunt ?? Infinity; if (!Number.isFinite(t)) return null;
  const P = paints(look), score = TRIO.map((m) => stands(P, m.dark, ramp(s[m.key]))), worst = score.indexOf(Math.max(...score)), found = score[worst] > SEEN, q = TRIO[worst];
  const near = found ? [TX + q.x + HELD[0], s[q.key] + HELD[1]] : [TX + (tall ? 212 : 268), 90], home = [TX + (tall ? 212 : 366), clamp(near[1], 0, 130)], into = phase(t, 0.1, 1.5), out = phase(t, 2.2, LIFE - 0.3);
  const to = between(between([near[0] + (tall ? 520 : 800), near[1] - 90], near, into), home, out);
  return { t, found, worst, has: found && t > CATCH, at: [to[0], to[1] + (found ? 0 : 30 * Math.sin(clamp((t - 1.3) / 1.4) * Math.PI * 2))], lean: 0.05 * Math.sin(t * 5) * (1 - into) };
}

export default {
  ask: "How does a moth come to look like the tree it rests on?",
  opening: { bird: 0, take: 0, fly: 0, wood: 0, alone: 0, strip: 0, off: 0, trio: 0, pale: -175, gray: 190, black: 110 },
  frame: [-330, -250, 560, 460], tall: [-175, -260, 350, 480],
  title: { set: {}, frame: [-335, -222, 520, 375], tall: [-158, -330, 316, 520] },
  beats: [
    { say: "Say ten peppered moths rest on this tree for the day. You see the black ones first.", at: "r", set: {}, frame: [-205, -272, 400, 462], tall: [-160, -440, 320, 560] },
    { say: "Here is a pale one. Its wings are flecked like the bark, dark dashes break up their edges, and it lies so flat that it hardly casts a shadow.", at: "r", set: {}, frame: [-22, -92, 184, 128], tall: [-14, -141, 160, 170] },
    { say: "A bird hunts by eye. It takes the moth it notices and misses the ones beside it. Those live to lay eggs, and their young mostly get the same coats.", at: "r", set: { bird: 1, take: 1 }, frame: [-415, -225, 606, 330], tall: [-275, -360, 400, 420] },
    { say: "This tree stood near Liverpool, England, in 1959. Coal smoke had turned the bark black. Now the pale moth is the one you see, and 93 of every 100 were black.", at: "l", set: { wood: 1, take: 1, bird: 1, fly: 1 }, frame: [-910, -92, 340, 440], tall: [-900, -690, 320, 700] },
    { say: "Then the air got cleaner and the bark grew pale. Year after year, birds picked off the black moths. In 1978 they were 83 of every 100, in 1991 they were 26, and in 1998 only about 12.", at: "bl", set: { wood: 1, take: 1 }, frame: [-925, -300, 1480, 772], tall: [-501, -1240, 1060, 1715] },
    { say: "There are ten moths on this tree.", at: "r", size: "l", room: [0, 0, 0.5, 1], set: { wood: 1, alone: 1, take: 1 }, frame: [205, -268, 330, 456], tall: [210, -505, 320, 860] },
    { say: "Take the tree away and there they are. Nobody painted these moths to match. For 40 years birds ate the ones that stood out, and these come from the ones that were missed.", at: "r", set: { wood: 1, alone: 1, strip: 1, take: 1 }, frame: [205, -268, 330, 456], tall: [210, -505, 320, 860] },
  ],
  play: { say: "This trunk is black at the top and clean at the bottom. Drag each moth to the place where it disappears, then send in the bird. Hide all three and it goes hungry.", at: "l", set: { wood: 1, alone: 1, strip: 1, off: 1, trio: 1, take: 1 }, frame: [TX - 160, -270, 590, 540], tall: [TX - 160, -285, 320, 560] },
  handles: TRIO.map((m, i) => ({ key: m.key, min: -235, max: 235, label: `Where the ${m.key} moth rests`, from: 8, at: (s, env) => { const h = hunt(s, env); return h?.has && h.worst === i ? [h.at[0] - HELD[0], h.at[1] - HELD[1]] : [TX + m.x, s[m.key]]; }, value: (s, env) => { const k = ramp(s[m.key]); return `The ${m.key} moth is on ${k > 0.7 ? "black" : k > 0.3 ? "gray" : "clean"} bark and ${stands(paints(env.look), m.dark, k) > SEEN ? "easy" : "hard"} to see`; } })),
  buttons: [{ name: "hunt", label: "Send in the bird", from: 8, lasts: LIFE, says: "The bird takes the moths that are easy to see" }],
  draw(g, s, env) {
    const { look, view, tall } = env, P = paints(look), M = size(tall), tree = (k) => (k - 2) * GAP + (k === 2 ? 0 : (k < 2 ? -800 : 1000) * (1 - phase(s.wood, k === 3 ? 0.1 : 0, 0.75 + 0.08 * k)));
    const rest = (p, dark, rot, k = {}) => moth(g, dark < 0.3 ? P.light : dark > 0.8 ? P.night : { ...look, edge: mix(look.soot, look.bark, 0.3) }, { at: p, size: M, rot, dark, shadow: 0.1, ...k });
    // the bird sits on a branch of its own
    const caller = (x, y, flip, lean, hold) => { const d = flip ? -1 : 1, limb = through([[x - 560 * d, y + 60], [x - 300 * d, y + 28], [x - 60 * d, y + 14], [x + 48 * d, y + 9]], 10); g.line(limb, { stroke: look.edge, thick: 17 + 2 * g.px, cap: "round" }).line(limb, { stroke: look.bark, thick: 17, cap: "round" }).line(limb.map((p) => [p[0], p[1] - 4]), { stroke: shade(look.bark, 0.4), thick: 3.5, alpha: 0.7 }); bird(g, look, { at: [x, y], size: 262, flip, lean, hold, gape: 0.8 }); };
    TREES.forEach((T, k) => {
      if (k < 3 && s.strip > 0.999) return;
      const x = tree(k) - (k < 3 ? 1900 * phase(s.strip, 0, 0.9) + 240 * smooth(s.alone) : 0), gone = k === 3 ? phase(s.strip, 0, 0.85) : 0, X = x - 1500 * gone;
      if (gone < 0.999) trunk(g, look, { id: `${T.year}${tall}`, dx: X, seed: 7 + k * 40, soot: () => T.soot, top: tall ? -1500 : -760, base: tall ? 450 : 400, spots: SPOTS.map((_, i) => [...at(i, tall), T.black.has(i)]) });
      if ((k !== 2 || s.wood > 0.02) && gone < 0.999) tag(g, look, tall ? [X, -640] : [X, 304], T.year, tall ? 1.7 : 1.08);
      if (x < view[0] - 300 || x > view[2] + 300) return;
      SPOTS.forEach(([, , rot], i) => {
        const p = at(i, tall), dark = T.black.has(i) ? 1 : 0; let q = [x + p[0], p[1]], lift = 0.03, r = rot;
        if (k === 3 && s.off > 0) { const f = phase(s.off, 0.03 * i, 0.55 + 0.03 * i); if (f > 0.995) return; q = [q[0] + f * f * 1000, q[1] - 380 * f + 40 * f * Math.sin(f * 9 + i)]; lift = 0.03 + 0.5 * Math.abs(Math.sin(f * 26)) * clamp(f * 8); r = lerp(rot, 1.2, clamp(f * 3)); }
        if (k === 2 && i === PREY && s.take > 0 && s.wood < 0.96) return; // the bird has it
        rest(q, dark, r, { lift, shadow: k === 3 ? lerp(0.1, 0.45, gone) : 0.1 });
      });
    });
    // the hunt on the first tree. The bird is off again before the camera leaves
    if (s.bird > 0) {
      const p = at(PREY, tall), reach = smooth(clamp(s.take * 2.2)), pull = smooth(clamp((s.take - 0.5) * 2)), far = 1 - phase(s.bird, 0.04, 0.44) + phase(s.fly, 0, 0.42), bx = p[0] - 141 - 88 * pull - 820 * far, by = p[1] + 123 + 20 * pull + 640 * far * (1 - 1.6 * phase(s.fly, 0, 0.3)), k = M / 88;
      if (far < 0.995) caller(bx, by, false, lerp(0, 0.03, reach) - 0.05 * pull, pull > 0 || s.take > 0.5 ? (b) => rest([b[0] + 4, b[1] + 8], 1, 0.95 - 0.5 * pull, { size: (88 * k) / 2.62, shadow: 0, lift: 0.25 * pull }) : undefined);
      if (s.take > 0 && !(pull > 0 || s.take > 0.5)) rest(p, 1, SPOTS[PREY][2]);
    }
    // three moths and a trunk that runs from black to clean
    if (s.trio > 0) {
      trunk(g, look, { id: "trio", dx: TX + 1200 * (1 - phase(s.trio, 0.05, 0.8)), seed: 131, soot: ramp, top: -900 });
      const h = hunt(s, env);
      TRIO.forEach((m, i) => { const f = 1 - phase(s.trio, 0.35 + 0.1 * i, 0.85 + 0.07 * i); if (h?.has && i === h.worst) return; rest([TX + m.x + 900 * f * f, s[m.key] - 260 * f + 30 * f * Math.sin(f * 8)], m.dark, m.rot + f, { lift: 0.03 + 0.5 * Math.abs(Math.sin(f * 24)) * clamp(f * 6) }); });
      if (h) caller(h.at[0], h.at[1], true, h.lean, h.has ? (b) => rest([b[0] + 4, b[1] + 8], TRIO[h.worst].dark, 0.9, { size: M / 2.62, shadow: 0, lift: 0.2 }) : undefined);
    }
  },
  notes: {
    answer: "Moths in one place are never all alike. Birds hunt by eye and eat the ones that stand out against the bark. The ones they miss lay eggs, and the young mostly have their parents' coats. Year after year the easy ones are removed, until most of the moths left look like the tree. Colors that hide an animal are called camouflage.",
    meet: [["Snowshoe hares", "They turn white for winter. With snow arriving later, white hares now sit on brown ground, and more of them get caught."], ["Soldiers", "Early in the First World War, French soldiers wore bright red trousers. Soon they had dull blue ones, and painters were hired to break up the outlines of the guns."], ["Cuttlefish", "A cuttlefish does change to match, in under a second, by stretching bags of color in its skin. A moth can't. It wears one coat for life."], ["Your own eyes", "They find things by their edges. That is why a jigsaw of sky is so slow, and why a moth's broken outline works."]],
    number: ["4,864", "Moths that Michael Majerus set out over six years near Cambridge, England, to see which ones birds ate. They took 29 of every 100 black ones and 21 of every 100 pale ones."],
    wrong: ["The moths changed color to hide.", "No moth changed. Each keeps the coat it hatched with. The mix changed, because the ones that were easy to see were eaten."],
    about: { name: "Camouflage", wiki: "https://en.wikipedia.org/wiki/Camouflage" }, see: ["cells/natural-selection", "cells/mutation", "animals/predators-and-prey"],
  },
};
