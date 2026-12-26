import { add, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast } from "./parts.mjs";

/** A fingertip coming from the reader's side, its tip at p. */
export function finger(g, look, M, p) {
  const at = (q) => M(add(p, q)), skin = mix(look.spruce, look.rosewood, 0.42), curve = (l, n = 8, c = false) => through(l, n, c).map(at), out = curve([[-38, 760], [-31, 220], [-28, 118], [-29, 70], [-26, 26], [-16, -2], [0, -11], [16, -2], [26, 26], [29, 70], [28, 118], [32, 220], [42, 760]]);
  cast(g, look, out, [12, 15], 0.42);
  g.poly(out, { fill: g.linear(at([-30, 60]), at([32, 60]), [[0, shade(skin, 0.24)], [0.4, skin], [1, shade(skin, -0.24)]]), stroke: look.edge, width: 1.4 });
  g.poly(curve([[-15, 44], [-16.5, 22], [-12, 4], [0, -2], [12, 4], [16.5, 22], [15, 44], [0, 49]], 8, true), { fill: g.linear(at([-16, 0]), at([16, 40]), [[0, shade(mix(skin, look.ivory, 0.6), 0.3)], [1, mix(skin, look.ivory, 0.35)]]), stroke: shade(skin, -0.45), width: 1.1 });
  g.line([[[-20, 112], [-8, 116], [8, 116], [20, 112]], [[-17, 122], [0, 125], [17, 122]], [[-19, 104], [0, 107], [19, 104]]].map((l) => curve(l, 6)), { stroke: shade(skin, -0.42), width: 1.1, alpha: 0.75 });
}
