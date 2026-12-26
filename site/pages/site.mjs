// Small scripts for the pages that are not drawings: the index and the requests board.
document.addEventListener("touchstart", () => {}, { passive: true }); // Safari shows a pressed look (:active) only on pages that listen for touches
export function index() {
  const $ = (q) => document.querySelector(q), box = $(".find input"), count = $(".find span"), az = $(".az"), items = [...document.querySelectorAll(".az li")], groups = [...document.querySelectorAll(".az section")], peek = $(".peek"), im = peek?.querySelector("img"), ways = [...document.querySelectorAll(".ways button")];
  const clean = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, ""), keys = items.map((li) => clean(li.dataset.k ?? li.textContent));
  let wall = null, tiles = [];
  const run = () => { const q = clean(box.value).trim().split(/\s+/), all = !box.value.trim(); let n = 0; items.forEach((li, i) => { const ok = q.every((w) => keys[i].includes(w)); li.hidden = !ok; if (tiles[i]) tiles[i].hidden = !ok; n += ok; }); groups.forEach((g) => (g.hidden = !g.querySelector("li:not([hidden])"))); wall?.querySelectorAll(".name").forEach((t) => (t.hidden = !all)); count.textContent = all ? "" : `${n} found`; };
  // every drawing at once, field by field, each on its own paper. Made only when somebody asks for it
  function hang() {
    wall = document.createElement("div"); wall.className = "wall";
    const paper = new Map(JSON.parse(az.dataset.fields).map(([slug, ...f]) => [slug, f])); let on = "";
    const tile = (href, ground, ink) => { const a = document.createElement("a"); a.href = href; a.style.cssText = `background:${ground};color:${ink};--g:${ground}`; wall.append(a); return a; };
    for (const { a, i } of items.map((li, i) => ({ a: li.firstElementChild, i, n: +li.dataset.n })).sort((x, y) => x.n - y.n)) {
      const slug = a.pathname.split("/")[1], [name, ground, ink] = paper.get(slug);
      if (slug !== on) { on = slug; const t = tile("/" + slug, ground, ink); t.className = "name"; t.textContent = name; }
      const t = (tiles[i] = tile(a.pathname, ground, ink)), im = new Image(), b = document.createElement("b"); im.loading = "lazy"; im.decoding = "async"; im.alt = ""; im.width = im.height = 360; im.src = a.dataset.i.replace(/-small(-560)?\./, "-mini."); b.textContent = a.firstChild.textContent; t.append(im, b);
    }
    az.after(wall);
  }
  function show(pictures) { if (pictures && !wall) hang(); if (wall) wall.hidden = !pictures; az.classList.toggle("on", !pictures); ways.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === pictures))); peek?.classList.remove("on"); run(); }
  const asked = () => location.hash !== "#list"; // pictures unless the address asks for the list
  ways.forEach((b, i) => b.addEventListener("click", () => { history.replaceState(null, "", i ? location.pathname : "#list"); show(!!i); }));
  addEventListener("hashchange", () => show(asked()));
  box?.addEventListener("input", run); box?.addEventListener("keydown", (e) => { if (e.key === "Enter") $(".az li:not([hidden]) a")?.click(); });
  show(asked());
  if (!peek || !matchMedia("(hover: hover)").matches) return;
  az.addEventListener("pointermove", (e) => { const a = e.target.closest("li a"); if (!a) return peek.classList.remove("on"); if (im.dataset.for !== a.dataset.i) { im.dataset.for = a.dataset.i; im.src = a.dataset.i; } peek.classList.add("on"); peek.style.transform = `translate(${Math.min(innerWidth - 260, e.clientX + 24)}px, ${Math.max(10, Math.min(innerHeight - 250, e.clientY - 120))}px)`; });
  az.addEventListener("pointerleave", () => peek.classList.remove("on"));
}
/** The Requests board (site/spacefast/sp/server.ts keeps it). Whoever votes gets a random key, kept in this browser and nowhere else, so that one browser has one vote for each field. No account and no cookie. */
export async function requests() {
  const note = document.querySelector(".note"), form = document.querySelector(".ask-form"), place = document.querySelector(".board"), down = "Requests are not answering. Try again in a minute.";
  const keep = (k, v) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } }, fresh = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  let mine = null; const voter = () => { mine ??= keep("voter"); if (!mine) { mine = fresh(); keep("voter", mine); } return mine; };
  let chosen = new Set(); try { chosen = new Set(JSON.parse(keep("votes") || "[]")); } catch { /* start again */ } const choose = (id, on) => { if (on) chosen.add(id); else chosen.delete(id); keep("votes", JSON.stringify([...chosen])); };
  const call = async (name, body) => { try { const r = await fetch("/wp-json/spacepress/v1/actions/" + name, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, voter: voter() }) } : { cache: "no-store" }), d = await r.json().catch(() => ({})); return r.ok ? d.data ?? d : { ok: false, message: r.status === 429 ? "That is a lot for one day. Try again tomorrow." : (r.status < 500 && d.detail) || down }; } catch { return { ok: false, message: down }; } };
  const ARROW = '<svg viewBox="0 0 14 9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 8l6-6 6 6"/></svg>', el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const told = (b) => { const n = +b.lastChild.textContent; b.setAttribute("aria-label", `Vote for ${b.dataset.name}, ${n} vote${n === 1 ? "" : "s"}`); }, press = (b, on) => b.setAttribute("aria-pressed", on);
  async function show() {
    const r = await call("board"); if (!r.ideas) return void place.replaceChildren(el("p", "none", r.message ?? down)); if (!r.ideas.length) return void place.replaceChildren(el("p", "none", "Nobody has asked for a field yet. Yours would be the first."));
    const list = el("ol", "votes"); r.ideas.forEach((idea, i) => { const li = el("li"), b = el("button", "vote"); b.type = "button"; b.dataset.id = idea.id; b.dataset.name = idea.name; b.innerHTML = ARROW; b.append(el("span", "", idea.votes)); press(b, chosen.has(idea.id)); told(b); li.append(el("span", "rank", String(i + 1).padStart(2, "0")), el("h2", "", idea.name), b); list.append(li); }); place.replaceChildren(list);
  }
  place.addEventListener("click", async (e) => { const b = e.target.closest(".vote"); if (!b || b.dataset.busy) return; b.dataset.busy = 1; const id = +b.dataset.id, on = b.getAttribute("aria-pressed") !== "true", n = b.lastChild, was = +n.textContent; press(b, on); n.textContent = was + (on ? 1 : -1); const r = await call("vote", { id, on }); if (r.ok) { press(b, r.voted); n.textContent = r.votes; choose(id, r.voted); } else { press(b, !on); n.textContent = was; note.textContent = r.message ?? down; } told(b); delete b.dataset.busy; });
  form.addEventListener("submit", async (e) => { e.preventDefault(); const b = form.querySelector("button"), d = Object.fromEntries(new FormData(form)); if (!d.website) delete d.website; b.disabled = true; const here = await planned(d.text), r = here ?? (await call("suggest", d)); b.disabled = false; note.textContent = r.message ?? ""; if (r.href) { const a = el("a", "", "Open it"); a.href = r.href; a.style.borderBottom = "1px solid"; note.append(" ", a); } if (r.outcome === "repeat" || r.outcome === "new") { if (r.outcome === "repeat") choose(r.id, true); await show(); } if (r.ok) form.reset(); });
  /** A field or a drawing the site already has. */
  async function planned(text) { const key = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "").replace(/([a-rt-z])s$/, "$1"), k = key(text), all = await (planned.all ??= fetch("/a/names.json").then((r) => r.json()).catch(() => [])), hit = k && all.find(([name]) => key(name) === k); return hit ? { ok: true, outcome: "planned", href: hit[1], message: hit[2] ? `${hit[0]} is already here, in ${hit[2]}.` : `${hit[0]} is already here.` } : null; }
  await show();
}
