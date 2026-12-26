import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { NINE, ballot, emblem, marksOf } from "./parts.mjs";

// A mobile. Fish and Sun hang from the two ends of a beam, each above its own ballots. Tulip hangs from the
// pivot, where a weight tips the beam neither way. So Tulip can only change the balance by taking ballots off an end.
const K = 0.74, BW = 110 * K, BH = 132 * K, GAP = 104, R = 62, NAMES3 = ["fish", "tulip", "sun"], NAMES2 = ["fish", "sun"];
const FIRST = 78 + R + 14 + BH / 2; // from the end of the beam down to the middle of the first ballot
const SUN = [0, 1, 2, 3], FISH = [4, 5, 6, 7, 8]; // places in NINE. The last two like Tulip best and Fish second
const arm = (env) => (env.tall ? 168 : 300), gone = (s) => range(5, (j) => smooth(part(s.took, j, j + 1)));
/** The tilt, in radians: the beam's own weight sits a little below the pivot, so it settles where the two pulls balance. */
const tilt = (s) => { const left = 5 - gone(s).reduce((a, u) => a + u, 0); return Math.atan(0.14 * (left - 4)); };
const PEN = { look: {}, px: 1 }; // stands in for the drawing when only a place on the page is needed
const cam = (g, s) => space(g, { yaw: s.yaw, pitch: 5, at: [0, 0] });
const tagAt = (n) => -(FIRST - BH / 2 - 14) - n * GAP - 24, KNOB = 54, tulipZ = (s) => 760 * (1 - smooth(s.tulip)) ** 1.5;

export default {
  ask: "How can a candidate who loses decide who wins?",
  live: true, still: 0,
  opening: { took: 0, tulip: 0, three: 0, yaw: -10, pull: 0 },
  frame: [-376, -82, 752, 838], tall: [-236, -76, 472, 830],
  title: { set: { took: 2, tulip: 1, three: 1, yaw: -16 }, frame: [-783, -83, 1252, 783], tall: [-226, -72, 452, 600], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "Nine ballots hang under the candidate each voter likes better. Fish has five, Sun has four, and the heavier side wins.", at: "r", set: {}, frame: [-376, -82, 752, 838], tall: [-236, -76, 472, 830] },
    { say: "Then Tulip enters the race, and every ballot gets a third name.", at: "l", set: { tulip: 1, three: 1, yaw: 12 }, frame: [-372, -82, 744, 868], tall: [-236, -76, 472, 830] },
    { say: "Two of the five voters under Fish like Tulip even better. They still put Fish above Sun.", at: "r", set: { tulip: 1, three: 1, yaw: -10 }, frame: [-370, 474, 150, 236], tall: [-236, 452, 142, 240] },
    { say: "A ballot can hang in only one place. These two leave Fish for Tulip, and the beam tips the other way.", at: "r", set: { took: 2, tulip: 1, three: 1, yaw: -14 }, frame: [-376, -92, 752, 770], tall: [-236, -82, 472, 760] },
    { say: "Sun wins without gaining a vote.", size: "l", at: "r", set: { took: 2, tulip: 1, three: 1, yaw: 24 }, frame: [110, -6, 310, 400], tall: [20, 0, 250, 360] },
    { say: "The yellow voter put Sun last, and helped Sun win by voting for Tulip. People call a candidate like Tulip a spoiler.", at: "l", set: { took: 2, tulip: 1, three: 1, yaw: -8 }, frame: [-66, 96, 132, 180], tall: [-62, 60, 124, 200] },
    { say: "Fish and Tulip appeal to the same five voters, so they split them, three and two. The four for Sun stay together. Four in one place beat five in two.", at: "bl", room: [0, 0, 1, 1], set: { took: 2, tulip: 1, three: 1, yaw: 6 }, frame: [-446, 84, 985, 616], tall: [-232, 40, 464, 620] },
  ],
  play: { say: "Pull the bead under Tulip down to take voters from Fish. Only two numbers make Sun the winner. Find them.", at: "r", set: { took: 1, tulip: 1, three: 1, yaw: 0, pull: 1 }, frame: [-376, -150, 752, 910], tall: [-240, -110, 480, 880] },
  handles: [{ key: "took", min: 0, max: 5, step: 1, glide: true, label: "Voters who leave Fish for Tulip", from: 8,
    value: (s) => { const n = Math.round(s.took), v = { Fish: 5 - n, Tulip: n, Sun: 4 }, top = Math.max(...Object.values(v)), won = Object.keys(v).filter((k) => v[k] === top); return `Fish ${v.Fish}, Tulip ${n}, Sun 4. ${won.length > 1 ? `${won.join(" and ")} are level` : `${won[0]} wins`}`; },
    at: (s) => cam(PEN, s).p([0, -16, tagAt(s.took) - KNOB]),
    drag: (p, s) => { const w = cam(PEN, s), a = w.p([0, -16, tagAt(0) - KNOB])[1], b = w.p([0, -16, tagAt(5) - KNOB])[1]; return clamp((5 * (p[1] - a)) / (b - a), 0, 5); } }],
  draw(g, s, env) {
    const { look } = env, w = cam(g, s), L = arm(env), q = tilt(s), t = env.t ?? 0, u = gone(s), took = u.reduce((a, v) => a + v, 0);
    const left = [-L * Math.cos(q), 0, -L * Math.sin(q)], right = [L * Math.cos(q), 0, L * Math.sin(q)], drop = tulipZ(s);
    const sway = (i) => Math.sin(t * 0.8 + i * 1.7) * 5 + Math.sin(t * 0.47 + i * 2.9) * 4;
    const string = (n) => ({ stroke: look.lead, thick: 1.7, layer: n });
    // the thread it all hangs from, the beam, and the loop at its middle
    w.line([[0, 0, 6], [0, 0, 1500]], { stroke: look.lead, thick: 2.6, layer: -0.2 });
    const turned = [["y", 90 - (q * 180) / Math.PI]], prof = [[0, -9], [5, -8], [7.4, -3], [7.4, 2], [4.4, 7], [5.4, 14], [8.8, L], [5.4, 2 * L - 14], [4.4, 2 * L - 7], [7.4, 2 * L - 2], [7.4, 2 * L + 3], [5, 2 * L + 8], [0, 2 * L + 9]];
    w.lathe({ profile: prof, at: left, turn: turned, color: look.wood, gloss: 0.35, n: 28, creases: [4, 5, 7, 8], layer: 0 });
    w.lathe({ profile: [[0, -8], [10.4, -7], [11.4, 0], [10.4, 7], [0, 8]], at: [0, 0, 0], turn: turned, color: look.lead, gloss: 0.6, n: 26, layer: 0.2 });
    // one string: thread, emblem, and a round tag that counts the ballots. The tag of whoever has the most fills with color
    const hang = (name, e, n, y, layer, i) => {
      w.line([[e[0], y + 3, e[2]], [e[0], y + 3, e[2] + tagAt(n) + 20]], string(layer));
      const a = ((sway(i) * 0.7) * Math.PI) / 180, U = [Math.cos(a), Math.sin(a), 0], N = [-Math.sin(a), Math.cos(a), 0], z = e[2] - 22 - R;
      range(6, (k) => { const d = (5 - k) * 2.2, front = k === 5, c = front ? look[name] : shade(look[name], -0.42); w.decal([e[0] + N[0] * d, y + N[1] * d, z], U, [0, 0, -1], (f) => { emblem(f, look, name, [0, 0], R, { color: c, cut: front ? shade(c, 0.66) : c }); }, { layer: layer + 0.02 + k * 0.01 }); });
      w.sphere({ at: [e[0], y, e[2] - 12], r: 4.6, color: look.wood, layer: layer + 0.01 });
      // the pull at the end of the thread under Tulip, tucked behind the tag until the reader needs it
      if (name === "tulip") { const z = e[2] + tagAt(n) - 6 - (KNOB - 6) * smooth(s.pull); w.line([[e[0], y + 2, e[2] + tagAt(n)], [e[0], y + 2, z]], string(layer + 0.03)); w.sphere({ at: [e[0], y + 2, z], r: 11, color: look.wood, gloss: 0.4, layer: layer + 0.04 }); }
      const c = [e[0], y - 3, e[2] + tagAt(n)], lead = clamp(n - Math.max(...Object.entries({ sun: 4, fish: 5 - took, tulip: took }).filter(([k]) => k !== name).map(([, v]) => v)));
      w.decal(c, U, [0, 0, -1], (f) => { const say = (fill, ring, ink) => { f.circle([0, 0], 22, { fill, stroke: look.edge, width: 1.2 }).circle([0, 0], 18, { stroke: ring, thick: 2.4 }); f.type(String(Math.round(n)), [0, 0.8], 24, { weight: 600, fill: ink }); }, y = 24 - 48 * lead;
        say(look.paper, look[name], look.ink); if (lead > 0) f.with({ clip: [[-24, y], [24, y], [24, 24], [-24, 24]] }, () => say(look[name], mix(look[name], look.paper, 0.75), look.paper)); }, { layer: layer + 0.05 });
    };
    hang("sun", right, 4, 0, 0.3, 1); hang("fish", left, 5 - took, 0, 0.3, 2);
    if (s.tulip > 0.001) hang("tulip", [0, 0, drop], took, -16, 0.8, 3);
    // every ballot. When a name is added, or a voter leaves, the paper turns right round on its thread and comes back changed
    const slot = (e, i, y) => [e[0], y, e[2] - FIRST - i * GAP];
    const paper = (id, at, turn, first, third, i, layer, back = first) => {
      const names = third ? NAMES3 : NAMES2, rank = first === "tulip" && NINE[id][0] !== "tulip" ? ["tulip", "fish", "sun"] : NINE[id], on = first ?? "fish";
      ballot(w, look, { at, k: K, turn: [["x", 90], ["z", turn + sway(i)]], names, marks: marksOf(rank.filter((n) => names.includes(n)), names), pick: { [on]: 1 }, yellow: id === 8, on: back, shade: 0, layer });
    };
    const spin = (i) => smooth(part(s.three, 0.35 + (i % 5) * 0.09, 0.68 + (i % 5) * 0.08));
    SUN.forEach((id, i) => { const v = spin(i); paper(id, slot(right, i, 0), 360 * v, "sun", v > 0.5, i, 0.5); });
    FISH.forEach((id, i) => {
      const j = 4 - i, m = u[j], v = spin(i + 1), A = slot(left, i, 0), B = slot([0, 0, drop], j, -16), arc = Math.sin(Math.PI * m);
      paper(id, [lerp(A[0], B[0], m), lerp(A[1], B[1], m) - 90 * arc, lerp(A[2], B[2], m) + 26 * arc], 360 * (v + m), m > 0.5 ? "tulip" : "fish", v > 0.5, i + 5, m > 0 && m < 1 ? 1.5 : m === 1 ? 1 : 0.5, m > 0 ? "tulip" : "fish");
    });
    w.done();
  },
  notes: {
    answer: "By splitting voters with a rival. When two candidates appeal to the same people, each of those voters can pick only one of them. Their votes are divided, while a third candidate keeps every supporter. That third candidate can finish first, even if most voters liked one of the others better. This is the spoiler effect.",
    meet: [["Florida, 2000", "George W. Bush won the state, and with it the presidency, by 537 votes. Ralph Nader, who came a distant third, had 97,488."], ["The United States, 1912", "Theodore Roosevelt and President Taft split the Republican vote. Woodrow Wilson won 40 of the 48 states with about 42 percent of the votes."], ["Dinner with friends", "Two pizza places and one curry house are on the list. The pizza lovers split, and everyone eats curry."], ["Changing the count", "With ranked choice, the last candidate drops out and those ballots move on. Here both would go back to Fish."]],
    number: ["2 of 9", "Votes for Tulip on this page. That is last place, and enough to change the winner."],
    wrong: ["A candidate with no chance makes no difference.", "Second choices are hidden when a ballot counts for only one name. A small candidate can take a few votes from one side only, and in a close race a few is enough."],
    about: { name: "Spoiler effect", wiki: "https://en.wikipedia.org/wiki/Spoiler_effect" }, see: ["voting/ranked-choice", "voting/plurality", "mechanics/leverage", "motion/center-of-mass"],
  },
};
