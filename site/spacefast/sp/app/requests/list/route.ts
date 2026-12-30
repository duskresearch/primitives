// The board as a plain list, for readers without JavaScript. /requests links to it.
// HEAD is the script every page starts with. Without it Spacefast shows its own banner here and counts people who said no (found by review on 26 December 2026).
import type { RouteCtx, RouteRequest, RouteResponse } from "spacepress/server";
import { HEAD, OURS } from "../../../lib/data";
import { MADE } from "../../../lib/made";

export const access = "anyone";
const safe = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(_request: RouteRequest, { db }: RouteCtx): Promise<RouteResponse> {
  let items = "";
  const seen: string[] = [];
  for (let from = 0; ; from += 100) {
    const rows = await db.system.ideas.list({ where: { status: "live" }, orderBy: { votes: "desc", createdAt: "desc" }, limit: 100, offset: from });
    items += rows.map((r) => `<li>${safe(r.name)}, ${r.votes} vote${r.votes === 1 ? "" : "s"}</li>`).join("");
    for (const r of rows) seen.push(r.normalized);
    if (rows.length < 100) break;
  }
  items += Object.keys(OURS).filter((k) => !seen.includes(k)).map((k) => `<li>${safe(OURS[k] ?? "")}, no votes yet</li>`).join("");
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><script>${HEAD}</script><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="board" content="${MADE}"><link rel="icon" href="/i/front/starling.png" type="image/png" sizes="96x96"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>Requests, as a list | Primitives</title><style>body{margin:0;padding:8vh 6vw;background:#11100d;color:#efe6d2;font:18px/1.6 Georgia,serif}a{color:inherit}h1{font-weight:500}</style></head><body><h1>Requests</h1>${items ? `<ol>${items}</ol>` : "<p>The list is empty.</p>"}<p><a href="/requests">Back to Requests</a></p></body></html>`;
  return { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "cross-origin-opener-policy": "same-origin", "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" }, body };
}
