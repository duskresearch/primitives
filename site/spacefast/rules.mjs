// The board's own rules (sp/lib/rules.ts), for the build and the tests, so that a name is compared the same way everywhere.
import { build } from "esbuild"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const made = await build({ entryPoints: [join(dirname(fileURLToPath(import.meta.url)), "sp/lib/rules.ts")], bundle: true, write: false, format: "esm", logLevel: "error" });
export const { keyOf, reads, rude, linkish, tidy, alike, shown } = await import("data:text/javascript;base64," + Buffer.from(made.outputFiles[0].text).toString("base64"));
/** A single drawing and a field can have the same name, so a drawing has a key of its own. */
export const drawingKey = (name) => "drawing " + keyOf(name);
