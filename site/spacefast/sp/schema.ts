// The Requests board. Held ideas wait here until somebody reads them. Open the table in the Spacefast dashboard and set status to live or hidden.
import { f, table } from "spacepress";
const staff = { read: "editor", create: "editor", update: "editor", delete: "editor" } as const;
export const ideas = table(
  { name: f.text().max(60), normalized: f.text().max(120), status: f.select(["live", "held", "hidden"]).default("held"), reason: f.text().max(60).optional(), votes: f.integer().default(0), asked: f.integer().default(1) },
  { access: staff },
).index(["normalized"], { unique: true });
/** One row for each idea a browser voted for. The key is random, made in that browser, and says nothing about who it is. A vote taken back stays as a deleted row: turning that off drops columns, and SpacePress 1.0.1 stops halfway through (26 December 2026). */
export const votes = table({ ideaId: f.integer(), voter: f.text().max(64) }, { access: staff }).index(["ideaId", "voter"], { unique: true });
