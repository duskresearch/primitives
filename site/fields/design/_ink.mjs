// Ink is see-through: printed on a color, it takes away more light from it. Canvas calls this "multiply".
const part = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
/** The color you see where ink a is printed on b, the same answer the canvas gives for blend: "multiply". */
export const over = (a, b) => "#" + [0, 1, 2].map((i) => Math.round(part(a, i) * part(b, i) * 255).toString(16).padStart(2, "0")).join("");
