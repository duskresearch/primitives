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
