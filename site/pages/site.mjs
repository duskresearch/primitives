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
  const call = async (name, body) => { try { const r = await fetch("/wp-json/spacepress/v1/actions/" + name, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, voter: voter() }) } : { cache: "no-store" }), d = await r.json().catch(() => ({})); return r.ok ? d.data ?? d : { ok: false, message: r.status === 429 ? "A lot of people are here right now. Please try again later." : (r.status < 500 && d.detail) || down }; } catch { return { ok: false, message: down }; } };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, buttons = () => [...place.querySelectorAll(".vote")], covers = place.querySelector(".covers"), rows = place.querySelector(".rows"), cloth = covers.dataset.cloth.split(",").map((c) => c.split(" ")), MANY = 24;
  /** An idea without a vote says Vote, so the page is not a column of zeros. */
  const count = (b, n, on) => { b.dataset.votes = n; b.lastChild.textContent = n || "Vote"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", `Vote for ${b.dataset.name}, ${n} vote${n === 1 ? "" : "s"}`); b.hidden = false; };
  const sum = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  /** What a visitor asked for gets a plain cover with its name on it, in the colors of one of the fields. */
  const cover = (idea) => { const li = el("li"), c = el("span", "cloth plain"), [g, k] = cloth[sum(idea.key) % cloth.length], b = buttons()[0].cloneNode(true); c.style.cssText = `background:${g};color:${k};--g:${g}`; const t = el("strong", "", idea.name); t.style.setProperty("--n", Math.max(...idea.name.split(" ").map((w) => w.length))); c.append(t); b.dataset.key = idea.key; b.dataset.name = idea.name; li.append(c, el("p", "", "Asked for by a visitor"), b); covers.append(li); return b; };
  async function show() {
    const r = await call("board"), list = r.ideas ?? []; for (const b of buttons()) if (!b.dataset.id) count(b, 0, false);
    for (const idea of list) { const own = buttons().find((x) => x.dataset.key === idea.key); if (!own && idea.key.startsWith("drawing ")) continue; const b = own ?? cover(idea); b.dataset.id = idea.id; b.closest("li").id = "idea-" + idea.id; count(b, idea.votes, chosen.has(idea.id)); }
    for (const ul of [covers, rows]) { const all = [...ul.children], by = all.toSorted((a, b) => b.querySelector(".vote").dataset.votes - a.querySelector(".vote").dataset.votes); if (by.some((x, i) => x !== all[i])) ul.append(...by); }
    const rest = [...covers.children].slice(MANY); place.querySelector(".all-of-them")?.remove(); if (rest.length && !covers.dataset.open) { rest.forEach((li) => { li.hidden = true; }); const b = el("button", "all-of-them", `Show all ${covers.children.length}`); b.type = "button"; b.addEventListener("click", () => { covers.dataset.open = 1; for (const li of covers.children) li.hidden = false; b.remove(); }); covers.after(b); }
  }
  place.addEventListener("click", async (e) => { const b = e.target.closest(".vote") ?? e.target.closest(".cloth")?.parentElement.querySelector(".vote"); if (!b || b.hidden || b.dataset.busy) return; /* a tap on the cover votes too */ b.dataset.busy = 1; const on = b.getAttribute("aria-pressed") !== "true", was = +b.dataset.votes; count(b, Math.max(0, was + (on ? 1 : -1)), on); const r = await call("vote", { id: +(b.dataset.id ?? 0), ours: b.dataset.key, on }); if (r.ok) { if (r.id) { b.dataset.id = r.id; choose(r.id, r.voted); } count(b, r.votes, r.voted); note.textContent = ""; } else { count(b, was, !on); note.textContent = r.message ?? down; note.scrollIntoView({ block: "center" }); } delete b.dataset.busy; });
  form.addEventListener("submit", (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(form)); if (!d.website) delete d.website; send(d); });
  const link = (text, href) => { const a = el("a", "", text); a.href = href; a.style.borderBottom = "1px solid"; note.append(" ", a); };
  async function send(d) { const b = form.querySelector("button"); b.disabled = true; const here = await planned(d.text), r = here ?? (await call("suggest", d)); b.disabled = false; note.textContent = r.message ?? "";
    // close to a subject we know, but not the same: the visitor says which one was meant
    if (r.outcome === "near") { for (const [text, next] of [["Yes", { ...d, text: r.name }], ["No, send mine", { ...d, sure: true }]]) { const p = el("button", "", text); p.type = "button"; p.addEventListener("click", () => send(next)); note.append(" ", p); } return; }
    if (r.href) link("Open it", r.href); if (r.outcome === "repeat" || r.outcome === "new") { if (r.id) choose(r.id, true); await show(); if (r.id) { const li = document.getElementById("idea-" + r.id); if (li) li.hidden = false; link("See it", "#idea-" + r.id); } } if (r.ok) form.reset(); }
  /** A field or a drawing the site already has. */
  async function planned(text) { const key = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, ""), one = (s) => [s, s.replace(/([a-rt-z])s$/, "$1"), s.replace(/es$/, ""), s.replace(/ies$/, "y")], k = key(text), forms = one(k), all = await (planned.all ??= fetch("/a/names.json").then((r) => r.json()).catch(() => [])), hit = k && (all.find(([name]) => key(name) === k) ?? all.find(([name]) => one(key(name)).some((f) => f && forms.includes(f)))); return hit ? { ok: true, outcome: "planned", href: hit[1], message: hit[2] ? `${hit[0]} is already here, in ${hit[2]}.` : `${hit[0]} is already here.` } : null; }
  await show();
}
