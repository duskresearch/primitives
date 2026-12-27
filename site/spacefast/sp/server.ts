// The Requests board: what is on it, and what a visitor can do there. site/pages/site.mjs has the script of the page that calls these three.
// The page itself is a finished file like all the others, so the board changes only when this folder or site/subjects.mjs does.
import { createHash } from "node:crypto";
import { mutation, query } from "spacepress";
import { HttpError } from "spacepress/server";
import { KNOWN, LINES, OURS } from "./lib/data";
import { about, alike, asksThe, keyOf, linkish, reads, shown, tidy } from "./lib/rules";

const mark = (voter: string): string => createHash("sha256").update(`primitives|${voter}`).digest("hex") as string;
const HELD = "Thanks. We will read it before it goes on the list.";
const NOT_A_FIELD = "That does not look like an idea for a drawing. Try a word or two, like Beekeeping.";
const NO_LINKS = "No links, please. A word or two is enough, like Beekeeping.";
// rateLimit counts everybody together: behind Spacefast every visitor who is not signed in has the same address (measured on 27 December 2026). So those numbers
// are only a ceiling for an attack, and what one browser may do is counted here. A browser has as many votes as there can be ideas worth voting for,
// and the list of what waits to be read has an end.
const MOST_VOTES = 150;
const MOST_HELD = 400;
const FULL = "Many ideas are waiting to be read. Please ask again in a few days.";
// An idea that waits to be read holds a vote too, and nobody can take that one back: it shows nowhere. So this must not promise that there is one to take back
const ENOUGH = "You have used all 150 votes. Ideas that still wait to be read count too. If one of your votes shows on this page, you can take it back and use it again.";
const checkKey = (voter: string): void => {
  if (voter.length < 16 || voter.length > 64) throw new HttpError(422, "invalid_input", "Reload the page and try again.");
};

/** The ideas on the board, most votes first, with the number the last vote left behind. Each vote counts the rows again before it writes that number, so a wrong one never stays. key: how the page finds its own card for one of our ideas (site/ideas.mjs). */
export const board = query({ access: "anyone", rateLimit: "6000/min", agents: false }, async ({ db }) => {
  const list: { id: number; key: string; name: string; votes: number }[] = [];
  for (let from = 0; ; from += 100) { // a hundred at a time, to the end
    const rows = await db.system.ideas.list({ where: { status: "live" }, orderBy: { votes: "desc", createdAt: "desc" }, limit: 100, offset: from });
    for (const r of rows) list.push({ id: r.id, key: r.normalized, name: r.name, votes: r.votes });
    if (rows.length < 100) break;
  }
  list.sort((a, b) => b.votes - a.votes);
  return { ideas: list };
});

export const vote = mutation(
  { access: "anyone", rateLimit: "6000/hour", agents: false },
  async ({ db }, { id, ours, voter, on }: { id: number; ours?: string; voter: string; on: boolean }) => {
    checkKey(voter);
    // One of our own ideas gets its row with its first vote
    let at = id;
    const name = OURS[ours ?? ""];
    if (at === 0 && ours && name) {
      const rows = await db.system.ideas.list({ where: { normalized: ours }, limit: 1 });
      const row = rows[0];
      if (row) at = row.id;
      else {
        if (!on) return { ok: true, voted: false, votes: 0, id: 0 };
        const made = await db.system.ideas.create({ name, normalized: ours, status: "live", votes: 0, asked: 0 });
        at = made.id;
      }
    }
    const idea = await db.system.ideas.get(at);
    if (!idea || idea.status !== "live") throw new HttpError(404, "not_found", "That idea is no longer on the list.");
    const key = mark(voter);
    const mine = await db.system.votes.list({ where: { ideaId: at, voter: key }, limit: 1 });
    const had = mine[0];
    if (on && !had) {
      if ((await db.system.votes.count({ where: { voter: key } })) >= MOST_VOTES) throw new HttpError(422, "enough", ENOUGH);
      await db.system.votes.create({ ideaId: at, voter: key });
    }
    if (!on && had) await db.system.votes.delete(had.id);
    const votes = await db.system.votes.count({ where: { ideaId: at } });
    await db.system.ideas.update(at, { votes });
    return { ok: true, voted: on, votes, id: at };
  },
);

export const suggest = mutation(
  { access: "anyone", rateLimit: "1200/hour", agents: false },
  async ({ db }, { text, voter, website, sure }: { text: string; voter: string; website?: string; sure?: boolean }) => {
    checkKey(voter);
    if (website) return { ok: true, outcome: "new", message: "Added to the list.", id: 0 };
    const name = tidy(text.slice(0, 200));
    if (linkish(name)) throw new HttpError(422, "no_links", NO_LINKS, "/text");
    if (!reads(name)) throw new HttpError(422, "not_a_field", NOT_A_FIELD, "/text");
    // The board is public. A subject we know goes up at once, under our own name for it. What somebody typed never goes up unread
    const drawing = OURS["drawing " + keyOf(name)];
    const known = drawing ?? (keyOf(name) === "constructor" ? undefined : KNOWN[keyOf(name)]); // SpacePress stops at that one word
    const key = drawing ? "drawing " + keyOf(name) : keyOf(known ?? name);
    const exact = await db.system.ideas.list({ where: { normalized: key }, limit: 1 });
    const same = exact[0];
    if (same) {
      if (same.status !== "live") {
        const before = await db.system.votes.list({ where: { ideaId: same.id, voter: mark(voter) }, limit: 1 });
        if (before.length === 0 && (await db.system.votes.count({ where: { voter: mark(voter) } })) < MOST_VOTES) await db.system.votes.create({ ideaId: same.id, voter: mark(voter) });
        const waiting = await db.system.votes.count({ where: { ideaId: same.id } });
        await db.system.ideas.update(same.id, { asked: same.asked + 1, votes: waiting });
        return { ok: true, outcome: "held", message: HELD, id: 0 };
      }
      const had = await db.system.votes.list({ where: { ideaId: same.id, voter: mark(voter) }, limit: 1 });
      if (had.length === 0) {
        if ((await db.system.votes.count({ where: { voter: mark(voter) } })) >= MOST_VOTES) throw new HttpError(422, "enough", ENOUGH);
        await db.system.votes.create({ ideaId: same.id, voter: mark(voter) });
      }
      const votes = await db.system.votes.count({ where: { ideaId: same.id } });
      await db.system.ideas.update(same.id, { votes });
      return { ok: true, outcome: "repeat", message: `Already on the list: ${same.name}. Your vote is counted.`, id: same.id };
    }
    if ((await db.system.votes.count({ where: { voter: mark(voter) } })) >= MOST_VOTES) throw new HttpError(422, "enough", ENOUGH);
    if (known) {
      const row = await db.system.ideas.create({ name: known, normalized: key, status: "live", votes: 1, asked: 1 });
      await db.system.votes.create({ ideaId: row.id, voter: mark(voter) });
      return { ok: true, outcome: "new", message: OURS[key] ? `Already on the list: ${known}. Your vote is counted.` : `${known} is on the list now, with your vote.`, id: row.id };
    }
    // Maybe a slip of the finger. Then we ask, and never decide for somebody: Baking is not Banking
    if (!sure) {
      const words = about(name);
      for (const k of Object.keys(LINES)) {
        const line = LINES[k] ?? "";
        if (asksThe(about(line), words)) return { ok: true, outcome: "near", message: `Do you mean this one? ${line}`, name: OURS[k] ?? "", id: 0 };
      }
      for (const k of Object.keys(KNOWN)) {
        const meant = KNOWN[k];
        if (meant && alike(k, key)) return { ok: true, outcome: "near", message: `Did you mean ${meant}?`, name: meant, id: 0 };
      }
    }
    if ((await db.system.ideas.count({ where: { status: "held" } })) >= MOST_HELD) throw new HttpError(422, "full", FULL);
    // Whoever asks gives the first vote. It counts from the day the idea goes on the list
    const held = await db.system.ideas.create({ name: shown(name), normalized: key, status: "held", reason: "unknown subject", votes: 1, asked: 1 });
    await db.system.votes.create({ ideaId: held.id, voter: mark(voter) });
    return { ok: true, outcome: "held", message: HELD, id: 0 };
  },
);
