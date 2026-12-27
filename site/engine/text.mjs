/** Straight quotes become the curved ones a book uses: "it's" with “ ” ‘ ’. After a digit a quote may mean feet or inches, so it is left alone unless it closes one that is open. */
export function curl(s) {
  s = String(s ?? ""); if (!/['"]/.test(s)) return s;
  let out = "", two = false, one = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i], p = s[i - 1] ?? " ", n = s[i + 1] ?? " ", opens = /[\s([{*\/\u2013\u2014\u201c"'-]/.test(p) && !/\s/.test(n);
    if (c === '"') { if (opens && !two) { out += "\u201c"; two = true; } else if (two || !/\d/.test(p)) { out += "\u201d"; two = false; } else out += c; }
    else if (c === "'") { if (opens && /\d/.test(n)) out += "\u2019"; else if (opens && !one) { out += "\u2018"; one = true; } else if (/\d/.test(p) && !one && !/[a-z]/i.test(n)) out += c; else { out += "\u2019"; if (!/[a-z]/i.test(n)) one = false; } }
    else out += c;
  }
  return out;
}
/** A number keeps its unit on the same line: "12 km", "1.4 million", "3 × 4". */
export const tie = (s) => s.replace(/(\d) (?=(?:km|cm|mm|nm|µm|m|kg|g|mg|s|ms|Hz|kHz|MHz|GHz|V|W|kW|A|N|K|J|°C|°F|mph|ft|percent|million|billion|trillion)(?![\w-]))/g, "$1\u00a0").replace(/(\d) ([×−+=÷]) (?=\d)/g, "$1\u00a0$2\u00a0");

const ONE = "degree centimeter millimeter kilometer nanometer micrometer meter mile inche second minute hour day week month year ton kilogram kilo gram liter volt newton watt cent square hundredth thousandth tenth electron electronvolt photon turn step beat wave tick coin cup mug pin picker car number pair piece row tile letter word swing mark vote win friend thread round apple point dot pixel sheet card sack bead weight hole bend rod lap trip loop stitche line share crease ripple semitone other slit cable peg".split(" ").join("|"), LONE = new RegExp(`(^|[^\\d.,+\\w] ?)1 (${ONE})s\\b( of \\w+)?( are\\b| have\\b)?`, "g");
/** One of a thing: a sentence that is made with a number says "1 degrees" when the number happens to be one. */
export const one = (s) => String(s ?? "").replace(LONE, (_, a, w, of = "", v = "") => `${a}1 ${w.replace(/(inch|stitch)e$/, "$1")}${of}${v && (v === " are" ? " is" : " has")}`).replace(/(^|[^\d.,+\w] ?)1 times as /g, "$1as ").replace(/((?:^|[^\d.,+])1 of (?:the )?\w+ [a-z]+ )(are|have|inherit|stand)\b/g, (_, a, v) => a + { are: "is", have: "has", inherit: "inherits", stand: "stands" }[v]).replace(/(^|[^\d.,+\w] ?)1 (loaves|leaves|teeth|feet|people)\b/g, (_, a, w) => `${a}1 ${{ loaves: "loaf", leaves: "leaf", teeth: "tooth", feet: "foot", people: "person" }[w]}`);
