// Color math in OKLab, so mixes stay clean and shadows keep their hue.
const cache = new Map();
const hexOf = (c) => {
  if (c[0] === "#") { let h = c.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); }
  const m = c.match(/[\d.]+/g).map(Number); return [m[0] / 255, m[1] / 255, m[2] / 255];
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const labs = new Map();
export function lab(c) {
  let v = labs.get(c);
  if (v) return v;
  const [r, g, b] = hexOf(c).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  v = [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  labs.set(c, v);
  return v;
}
const two = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0");
export function unlab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return "#" + two(gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)) + two(gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)) + two(gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s));
}
const memo = (key, make) => { let v = cache.get(key); if (v === undefined) { if (cache.size > 20000) cache.clear(); cache.set(key, (v = make())); } return v; };
/** Blend two colors. t from 0 (a) to 1 (b). */
export const mix = (a, b, t) => { const q = Math.round(Math.min(1, Math.max(0, t)) * 128); return q === 0 ? a : q === 128 ? b : memo(a + b + q, () => { const A = lab(a), B = lab(b), u = q / 128; return unlab([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * u)); }); };
/** Same color, lit (k > 0) or in shadow (k < 0). k from -1 to 1. Shadows cool slightly, lights warm slightly. */
export const shade = (c, k) => { const q = Math.round(Math.min(1, Math.max(-1, k)) * 96); return q === 0 ? c : memo(c + "~" + q, () => { const [L, a, b] = lab(c), u = q / 96; return unlab(u > 0 ? [L + (0.985 - L) * u * 0.75, a * (1 - u * 0.35), b * (1 - u * 0.3) + 0.012 * u] : [L * (1 + u * 0.72), a * (1 + u * 0.18), b * (1 + u * 0.22) - 0.012 * -u]); }); };
/** Same color, see-through. */
export const alpha = (c, a) => { const q = Math.round(Math.min(1, Math.max(0, a)) * 255); return memo(c + "@" + q, () => { const [r, g, b] = hexOf(c); return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${(q / 255).toFixed(3)})`; }); };
/** A ramp through several colors. */
export const ramp = (colors, t) => { const n = colors.length - 1, u = Math.min(1, Math.max(0, t)) * n, i = Math.min(n - 1, Math.floor(u)); return mix(colors[i], colors[i + 1], u - i); };
/** Contrast ratio between two colors, as WCAG counts it. */
export const contrast = (a, b) => { const y = (c) => { const [r, g, l] = hexOf(c).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * l; }, A = y(a), B = y(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
/** Color of light at a wavelength in nanometers, softened to sit with printed inks. */
export function wavelength(nm) {
  return memo("nm" + Math.round(nm), () => {
    const stops = [[380, "#6d4fa3"], [430, "#5a5fd0"], [470, "#3f8fdc"], [500, "#3cc0b4"], [530, "#5fcf76"], [570, "#d9dc55"], [590, "#f6c445"], [610, "#f7973f"], [640, "#ee5b43"], [700, "#c23a3a"]];
    if (nm <= 380) return stops[0][1];
    for (let i = 1; i < stops.length; i++) if (nm <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (nm - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
    return stops.at(-1)[1];
  });
}
/** The field's ink, or its cream, whichever reads on this color. */
export const inkOn = (look, g) => [look.ink, look.cream, look.ground, "#f6efdf", "#17130f"].filter(Boolean).find((c) => contrast(c, g) > 4.6) ?? (contrast("#17130f", g) > contrast("#f6efdf", g) ? "#17130f" : "#f6efdf");
