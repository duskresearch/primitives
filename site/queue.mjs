// A few browsers at a time on this machine. Whoever comes later waits in line, and gives the turn back when the program ends.
import { closeSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync, writeSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const AT_ONCE = 12, dir = join(dirname(fileURLToPath(import.meta.url)), ".shots/.turns"), line = join(dir, "line");
let mine = null;
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code !== "ESRCH"; } }, drop = (f) => { try { unlinkSync(f); } catch {} };
export async function turn() {
  if (mine || process.env.LEAD) return;
  mkdirSync(line, { recursive: true });
  const me = `${Date.now()}-${process.pid}`, ticket = join(line, me); writeFileSync(ticket, ""); process.on("exit", () => { drop(ticket); if (mine) try { if (readFileSync(mine, "utf8") === String(process.pid)) drop(mine); } catch {} });
  for (;;) {
    const free = []; for (let i = 0; i < AT_ONCE; i++) { const f = join(dir, String(i)); try { const pid = Number(readFileSync(f, "utf8")); if (pid && !alive(pid)) { drop(f); free.push(f); } } catch { free.push(f); } }
    const before = readdirSync(line).filter((f) => f < me && (alive(Number(f.split("-")[1])) || drop(join(line, f)))).length;
    if (before < free.length) for (const f of free) try { const fd = openSync(f, "wx"); writeSync(fd, String(process.pid)); closeSync(fd); mine = f; drop(ticket); return; } catch {}
    await new Promise((ok) => setTimeout(ok, 300 + 300 * Math.random()));
  }
}
