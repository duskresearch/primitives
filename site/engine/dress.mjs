// The three colors that words take on a page of another color. The page is sent with them for its first screen (template.mjs), and the reader sets them for every step after it (reader.mjs).
import { contrast, inkOn, mix } from "./color.mjs";
export function dressed(look, key) { const ground = look[key] ?? key, ink = inkOn(look, ground); return { ground, ink, soft: [0.76, 0.82, 0.88, 0.94].map((k) => mix(ground, ink, k)).find((c) => contrast(c, ground) >= 4.6) ?? ink }; }
