// Benford's law: the data, and where every bead goes.
import { TAU, hash, polar, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

/** How many people lived in each of 217 countries and territories in 2023 (World Bank, SP.POP.TOTL), largest first. */
export const PEOPLE = [
  1438069596, 1410710000, 336755052, 281190067, 247504495, 227882945, 211140729, 171466990, 143826130, 129739759, 128691692, 124516650, 114891199, 114535772, 105789731,
  100352192, 90608707, 85325965, 83287273, 71702435, 68552653, 68526000, 66617606, 63212384, 58984216, 55339003, 54133798, 52321152, 51712619, 50042791, 48656601,
  48352528, 46164219, 45538401, 45074049, 41454761, 40049088, 39390799, 37732836, 37712505, 36749906, 36687353, 35652307, 35126298, 33845617, 33787914, 33702731,
  33635160, 31195932, 31165654, 29694614, 28372687, 28300854, 26659922, 26418204, 26159867, 23769127, 23594623, 23025776, 22037000, 21104482, 20723965, 20330104,
  19658835, 19319064, 19061402, 18358615, 18124838, 18077573, 17980083, 17877117, 17423880, 16340822, 14405468, 14111034, 13954471, 13689450, 12244159, 12200431,
  11779946, 11637398, 11483374, 11439213, 11331265, 11067026, 11019931, 10864042, 10644851, 10536632, 10483751, 10389799, 10389635, 10388816, 10153958, 9849000, 9592186,
  9178298, 9131761, 8888822, 8460512, 8223850, 7664993, 7536100, 7364438, 7305659, 7099750, 6844146, 6823613, 6623183, 6446596, 6309624, 6182885, 5946952, 5917648,
  5773493, 5583911, 5519594, 5493031, 5426740, 5311538, 5200000, 5165775, 5152421, 5105525, 5049269, 5022441, 4853420, 4458759, 3868779, 3859686, 3490859, 3470390,
  3388081, 3203794, 3185073, 3063005, 2964300, 2963095, 2871585, 2839786, 2697845, 2484789, 2480244, 2429352, 2411658, 2311472, 2153339, 2120461, 1886907, 1847549,
  1827816, 1682668, 1577059, 1384286, 1370286, 1367510, 1344976, 1248647, 1230506, 1152944, 924145, 850387, 826353, 800005, 786385, 678800, 666430, 628886, 623529,
  552747, 525994, 522331, 458949, 411106, 399440, 385663, 320409, 289870, 282336, 281118, 230871, 216663, 179285, 167691, 166506, 154654, 132530, 119773, 117081, 112630,
  107359, 104917, 104597, 101323, 93316, 84165, 80856, 73038, 66510, 64698, 56865, 54394, 47521, 46758, 46198, 45143, 42749, 39846, 38985, 38956, 38827, 38471, 33860,
  27515, 17727, 11875, 9816,
];

export const first = (n) => +String(Math.floor(n))[0];
/** The dial: once round is ten times bigger. 1 is at the top and it runs clockwise. */
export const turnOf = (n) => Math.log10(n) % 1;
export const angle = (t) => t * TAU - TAU / 4;
/** The first digit at a place on the dial. */
export const digitAt = (t) => Math.floor(10 ** (t - Math.floor(t)) + 1e-9);

// In the bins: three to a row, in the order they drop. On a phone two to a row, which makes the rack tall and narrow.
export const RACK = { n: 9, wide: 66, high: 486, per: 3, type: 38 }, RACK_TALL = { n: 9, wide: 46, high: 700, per: 2, type: 34 };
const fill = Array(10).fill(0);
export const COUNTRY = PEOPLE.map((n, i) => ({ n, i, digit: first(n), t: turnOf(n), rank: hash(i, 3) })).sort((a, b) => a.rank - b.rank).map((c, order) => ({ ...c, order, k: fill[c.digit]++ }));
export const inBins = ({ digit, k }, B) => [(digit - 0.5 - B.n / 2) * B.wide + ((k % B.per) - (B.per - 1) / 2) * 20.4, 240 - 10 - Math.floor(k / B.per) * 20];
/** How high every bin would be filled if the beads were shared out evenly. */
export const even = (B) => 240 - (PEOPLE.length / 9 / B.per) * 20;

// On the dial: each bead sits at its own angle, in the innermost ring that has room for it.
export const PLATE = 104, FIRST_RING = 126, RING = 21;
{
  const rings = [];
  for (const c of [...COUNTRY].sort((a, b) => a.t - b.t)) {
    let r = 0; for (; ; r++) { const need = 20.6 / (FIRST_RING + r * RING) / TAU, on = (rings[r] ??= []); if (on.every((t) => { const d = Math.abs(t - c.t); return Math.min(d, 1 - d) >= need; })) { on.push(c.t); break; } }
    c.ring = r;
  }
  COUNTRY.rings = rings.length;
}
export const FACE = FIRST_RING + (COUNTRY.rings - 1) * RING + 18, RIM = FACE + 52;
export const onDial = (c, turn = 0) => polar(FIRST_RING + c.ring * RING, angle(c.t + turn));

// A town of 1,000 people that grows 6 percent a year, one bead for each year until it reaches 20,000. The beads wind slowly outward, so a second lap lies outside the first.
export const GROWTH = 1.06, YEAR = Math.log10(GROWTH);
export const TOWN = range(52, (y) => ({ y, t: y * YEAR })).map((c) => ({ ...c, at: polar(FACE - 52 + 23 * c.t, angle(c.t)) }));

/** The dial itself: a cream face in nine slices, a wooden rim with the digits cut into it. The stretch of rim for 1 is painted red. */
export function dial(g, look) {
  const wood = look.wood, O = [0, 0];
  g.shadow([12, RIM * 0.06 + 16], RIM * 1.03, RIM * 1.03, 0.4);
  g.circle(O, RIM, { fill: g.linear([-RIM, -RIM], [RIM, RIM], [[0, shade(wood, 0.34)], [0.5, wood], [1, shade(wood, -0.22)]]), stroke: look.edge, width: 1.4 });
  g.circle(O, RIM - 6, { stroke: shade(wood, -0.3), width: 1, alpha: 0.6 }).circle(O, RIM - 7.4, { stroke: shade(wood, 0.6), width: 1, alpha: 0.7 });
  const first = [angle(0), angle(Math.log10(2))], sweep = (r) => range(41, (j) => polar(r, first[0] + ((first[1] - first[0]) * j) / 40)), red = look.red;
  g.poly([...sweep(RIM - 1), ...sweep(FACE).reverse()], { fill: g.linear(polar(RIM, first[0]), polar(RIM, first[1]), [[0, shade(red, 0.14)], [0.55, red], [1, shade(red, -0.2)]]), stroke: look.edge, width: 1.2 }).line(sweep(RIM - 7.4), { stroke: shade(red, 0.5), width: 1, alpha: 0.7, cap: "butt" });
  for (let d = 1; d <= 9; d++) {
    const a = angle(Math.log10(d)), b = angle(Math.log10(d + 1)), m = (a + b) / 2;
    g.wedge(O, FACE, a, b, { fill: d === 1 ? mix(look.cream, look.red, 0.26) : d % 2 ? look.cream : mix(look.cream, look.wood, 0.14) });
    g.with({ at: polar(FACE + 26, m) }, () => g.type(String(d), [0.8, 1.6], 42, { fill: d === 1 ? shade(red, -0.45) : shade(wood, 0.65), weight: 600 }).type(String(d), [0, 0], 42, { fill: d === 1 ? look.cream : look.ink, weight: 600 }));
  }
  for (let d = 1; d <= 9; d++) { const a = angle(Math.log10(d)); g.line([polar(PLATE, a), polar(FACE, a)], { stroke: shade(look.brass, -0.35), width: 1.6 }).line([polar(FACE, a), polar(RIM - 8, a)], { stroke: shade(wood, -0.45), width: 1.6 }); }
  g.circle(O, FACE, { stroke: look.edge, width: 1.4 }).arc(O, FACE - 3, Math.PI * 0.95, Math.PI * 1.6, { stroke: look.shadow, thick: 6, alpha: 0.16 });
}
/** The brass plate in the middle. lines: { big, small, over, ink, alpha }, one of them showing at a time. */
export function plate(g, look, lines) {
  const O = [0, 0], b = look.brass;
  g.shadow([5, 8], PLATE * 1.02, PLATE * 1.02, 0.4).circle(O, PLATE, { fill: g.linear([-80, -80], [80, 80], [[0, shade(b, 0.55)], [0.45, shade(b, 0.12)], [1, shade(b, -0.3)]]), stroke: look.edge, width: 1.3 });
  g.circle(O, PLATE - 9, { fill: look.cream, stroke: look.edge, width: 1 });
  for (const { big, small, over, ink = look.ink, alpha = 1 } of lines) if (alpha > 0) {
    g.type(big, [0, small ? -11 : 8], small ? 56 : 150, { fill: ink, weight: 600, alpha });
    if (over) g.type(over, [0, -56], 31, { fill: look.ink, alpha });
    if (small) g.type(small, [0, 33], 33, { fill: look.ink, italic: true, alpha });
  }
}
