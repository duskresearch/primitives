// Writes glyphs.mjs: the outlines of the letters this page sets by hand, and every word shaped with its real kerning.
// Run it again only when the words change:   node site/landing/primitive/q/glyphs.build.mjs <a static TTF of EB Garamond at weight 500>
// Make that TTF with:   uvx --from "fonttools[woff]" fonttools varLib.instancer engine/fonts/full/eb-garamond-latin-wght-normal.woff2 wght=500 -o eb500.ttf   (then save it again with flavor None)
import { createRequire } from "node:module"; import { readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { ASKS } from "./asks.mjs";
const here = dirname(fileURLToPath(import.meta.url)), hb = await createRequire(import.meta.url)("harfbuzzjs"), blob = hb.createBlob(readFileSync(process.argv[2])), font = hb.createFont(hb.createFace(blob, 0));
const words = [...new Set(ASKS.flatMap((q) => q.ask.split(" ")))].sort(), G = {}, W = {};
for (const w of words) { const b = hb.createBuffer(); b.addText(w); b.guessSegmentProperties(); hb.shape(font, b); let x = 0; W[w] = [b.json().map((q) => { G[q.g] ??= font.glyphToPath(q.g).replace(/,/g, " "); const out = [q.g, x + q.dx, q.ax, q.cl]; x += q.ax; return out; }), x]; b.destroy(); }
const sp = hb.createBuffer(); sp.addText(" "); sp.guessSegmentProperties(); hb.shape(font, sp);
writeFileSync(join(here, "glyphs.mjs"), `// Made by glyphs.build.mjs. EB Garamond (SIL Open Font License), weight 500, 1000 units to the em, y up.\n// words: [[glyph, x, advance, first character], ...], width\nexport const SPACE = ${sp.json()[0].ax};\nexport const GLYPHS = ${JSON.stringify(G)};\nexport const WORDS = ${JSON.stringify(W)};\n`);
console.log(words.length, "words,", Object.keys(G).length, "glyphs");
