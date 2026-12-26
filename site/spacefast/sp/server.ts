// The Requests board: what is on it, and what a visitor can do there. site/pages/site.mjs has the script of the page that calls these three.
// The page itself is a finished file like all the others, so the board changes only when this folder or site/subjects.mjs does.
import { createHash } from "node:crypto";
import { mutation, query } from "spacepress";
import { HttpError } from "spacepress/server";
import { KNOWN } from "./lib/data";
import { alike, keyOf, reads, shown, tidy } from "./lib/rules";

const mark = (voter: string): string => createHash("sha256").update(`primitives|${voter}`).digest("hex") as string;
const HELD = "Thanks. We will read it before it goes on the list.";
const NOT_A_FIELD = "That does not look like a field. Try a word or two, like Beekeeping.";
const checkKey = (voter: string): void => {
  if (voter.length < 16 || voter.length > 64) throw new HttpError(422, "invalid_input", "Reload the page and try again.");
};

/** The ideas on the board, most votes first. Votes are counted from their rows each time, so two people at once can't leave a wrong number behind. */
export const board = query({ access: "anyone", rateLimit: "120/min", agents: false }, async ({ db }) => {
  const rows = await db.system.ideas.list({ where: { status: "live" }, orderBy: { votes: "desc", createdAt: "desc" }, limit: 100 });
  const list: { id: number; name: string; votes: number }[] = [];
  for (const r of rows) list.push({ id: r.id, name: r.name, votes: await db.system.votes.count({ where: { ideaId: r.id } }) });
  list.sort((a, b) => b.votes - a.votes);
  return { ideas: list };
});

export const vote = mutation(
  { access: "anyone", rateLimit: "100/day", agents: false },
  async ({ db }, { id, voter, on }: { id: number; voter: string; on: boolean }) => {
    checkKey(voter);
    const idea = await db.system.ideas.get(id);
    if (!idea || idea.status !== "live") throw new HttpError(404, "not_found", "That idea is no longer on the list.");
    const key = mark(voter);
    const mine = await db.system.votes.list({ where: { ideaId: id, voter: key }, limit: 1 });
    const had = mine[0];
    if (on && !had) await db.system.votes.create({ ideaId: id, voter: key });
    if (!on && had) await db.system.votes.delete(had.id);
    const votes = await db.system.votes.count({ where: { ideaId: id } });
    await db.system.ideas.update(id, { votes });
    return { ok: true, voted: on, votes };
  },
);

export const suggest = mutation(
  { access: "anyone", rateLimit: "30/day", agents: false },
  async ({ db }, { text, voter, website }: { text: string; voter: string; website?: string }) => {
    checkKey(voter);
    if (website) return { ok: true, outcome: "new", message: "Added to the list.", id: 0 };
    const name = tidy(text.slice(0, 200));
    if (!reads(name)) throw new HttpError(422, "not_a_field", NOT_A_FIELD, "/text");
    const key = keyOf(name);
    // the very same idea first, then one with a typo among those on the board
    const exact = await db.system.ideas.list({ where: { normalized: key }, limit: 1 });
    const near = exact.length > 0 ? exact : (await db.system.ideas.list({ where: { status: "live" }, orderBy: { votes: "desc" }, limit: 100 })).filter((r) => alike(r.normalized, key));
    const same = near[0];
    if (same) {
      if (same.status !== "live") {
        await db.system.ideas.update(same.id, { asked: same.asked + 1 });
        return { ok: true, outcome: "held", message: HELD, id: 0 };
      }
      const had = await db.system.votes.list({ where: { ideaId: same.id, voter: mark(voter) }, limit: 1 });
      if (had.length === 0) await db.system.votes.create({ ideaId: same.id, voter: mark(voter) });
      const votes = await db.system.votes.count({ where: { ideaId: same.id } });
      await db.system.ideas.update(same.id, { votes });
      return { ok: true, outcome: "repeat", message: `Already on the list: ${same.name}. Your vote is counted.`, id: same.id };
    }
    // The board is public. A subject we know goes up at once, under our own name for it. What somebody typed never goes up unread
    const known = KNOWN[key];
    if (known) {
      const row = await db.system.ideas.create({ name: known, normalized: key, status: "live", votes: 0, asked: 1 });
      return { ok: true, outcome: "new", message: "Added to the list.", id: row.id };
    }
    await db.system.ideas.create({ name: shown(name), normalized: key, status: "held", reason: "unknown subject", votes: 0, asked: 1 });
    return { ok: true, outcome: "held", message: HELD, id: 0 };
  },
);
