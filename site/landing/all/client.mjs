// In every part one band stands open around its living drawing. Point at another and it takes over, so the page never changes its height. A click unfolds the names inside.
import { live } from "../live.mjs"; import { know, narrow, plain, rank } from "../../engine/rank.mjs"; import { DRAW } from "./cuts.mjs";
document.documentElement.classList.add("js"); document.addEventListener("touchstart", () => {}, { passive: true });
const $$ = (s, r = document) => [...r.querySelectorAll(s)], parts = $$(".part").map((el) => ({ el, bands: $$(".field", el), open: null })), all = parts.flatMap((p) => p.bands), box = document.querySelector(".find input"), told = document.querySelector(".find span"), none = document.querySelector(".none"), hover = matchMedia("(hover: hover)");
const out = new Map(), FIRST = ["color", "electricity", "watches", "cooking", "animals", "weather", "statistics", "chess"]; // the band that stands open in each part when the reader arrives

function fill(row) {
  if (out.has(row)) return; const sum = row.querySelector("summary"), gap = row.querySelector(".gap"), c = document.createElement("canvas"), s = row.dataset.slug, o = DRAW[s] ?? {}, me = { c }; out.set(row, me); c.setAttribute("aria-hidden", "true"); sum.prepend(c);
  const fit = (st) => { const b = c.getBoundingClientRect(), q = gap.getBoundingClientRect(), k = (o.z ?? 1) * Math.min(q.width / st.base[2], (st.h * 0.94) / st.base[3]) || 0.01, x = q.left + q.width / 2 - b.left; st.fits = st.fits.map(() => ({ k: Math.max(k, me.k * 0.4 || k), x: st.base[0] + st.base[2] / 2 + (st.w / 2 - x) / k, y: st.base[1] + st.base[3] / 2 })); me.k = Math.max(me.k ?? 0, k); };
  live(c, o.of ?? s, { pose: o.pose, thumb: true, draw: (st, t, now, a) => { st.base ??= st.poses[Math.round(a.pose)].frame; fit(st); st.render(a.pose, t); } }).then((a) => { me.live = a; c.classList.add("in"); if (me.gone) a.end(); });
}
function empty(row) { const me = out.get(row); if (me && !me.bye) me.bye = setTimeout(() => { me.gone = true; me.live?.end(); me.c.remove(); out.delete(row); }, 800); }
function show(p, row) { if (p.open === row) return; if (p.open) { p.open.classList.remove("open"); empty(p.open); } p.open = row; if (!row) return; row.classList.add("open"); const me = out.get(row); if (me?.bye) { clearTimeout(me.bye); me.bye = 0; } if (p.seen) setTimeout(() => p.open === row && fill(row), 60); }

// the part on screen shows a drawing: the first field, or on a phone the one nearest the middle
const see = new IntersectionObserver((es) => { for (const e of es) { const p = parts.find((q) => q.el === e.target); p.seen = e.isIntersecting; if (p.seen && p.open) fill(p.open); if (!p.seen && p.open) empty(p.open); } }, { rootMargin: "25% 0px" });
for (const p of parts) { show(p, p.bands.find((b) => FIRST.includes(b.dataset.slug)) ?? p.bands[0]); see.observe(p.el); p.el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || box.value.trim()) return; const r = e.target.closest?.(".field"); if (r) show(p, r); }); p.el.addEventListener("focusin", (e) => { const r = e.target.closest?.(".field"); if (r && e.target.matches("summary:focus-visible")) show(p, r); }); }
if (!hover.matches) addEventListener("scroll", () => requestAnimationFrame(() => { if (box.value.trim()) return; const m = innerHeight * 0.5; for (const p of parts) if (p.seen) { const near = p.bands.map((b) => { const q = b.querySelector("summary").getBoundingClientRect(); return [Math.abs(q.top + q.height / 2 - m) - (b === p.open ? 40 : 0), b]; }).sort((a, b) => a[0] - b[0])[0]; if (near[0] < innerHeight * 0.4) show(p, near[1]); } }), { passive: true });
for (const r of all) r.querySelector("details").addEventListener("toggle", (e) => r.classList.toggle("unfolded", e.target.open));

// search narrows the bands to what was asked for and unfolds them. What is shown and what Enter opens is decided in engine/rank.mjs, where the search of the menu gets its order too. The page itself knows every name and line. The list with the words people use for them is fetched when somebody reaches for the field
const bands = all.map((row) => { const go = row.querySelector(".go a"); return { row, d: row.querySelector("details"), go, href: go.pathname, name: plain(go.textContent.replace(/^Open /, "")), list: $$(".list li", row).map((li) => { const a = li.querySelector("a"); return { li, go: a, href: a.pathname, name: plain(li.querySelector("strong").textContent), text: plain(li.textContent) }; }) }; }), links = new Map(bands.flatMap((b) => [b, ...b.list]).map((p) => [p.href, p.go]));
let was = "", book = null, asked = null, enter = null, first = null, going = false;
const fetchIt = () => (asked ??= fetch(document.querySelector("[data-find]").dataset.find).then((r) => r.json()).then((D) => { book = know(D); }).catch(() => { asked = null; }).then(() => { if (box.value.trim()) run(); if (going) open(); }));
function run() {
  const hits = book && rank(book, box.value).map((it) => it.href), { q, shown, whole, loose, enter: to } = narrow(bands, box.value, hits); let n = 0; document.documentElement.classList.toggle("asking", !!q);
  for (const b of bands) { let k = 0; for (const { li, href } of b.list) { li.hidden = !!q && !shown.has(href); k += !li.hidden; } if (q !== was || (b.row.hidden && k)) b.d.open = !!q && k > 0; b.row.hidden = !k; b.row.classList.toggle("whole", whole.has(b.href)); n += k; }
  for (const p of parts) p.el.hidden = p.bands.every((b) => b.hidden); const wait = !n && !book && !!asked; none.hidden = n > 0 || wait; told.textContent = q && !wait ? `${n} found` : ""; was = q; enter = links.get(to) ?? null; first = loose ? enter : null;
  // nothing has these words in its name or its line, and the best of what the list knows may be far down
  if (first) { const r = first.closest(".field").getBoundingClientRect(), bar = box.closest(".find").getBoundingClientRect().bottom, a = first.getBoundingClientRect(); if (r.top < bar || a.bottom > innerHeight * 0.6) scrollBy({ top: r.top - bar, behavior: "instant" }); }
}
/** Enter opens the best answer. Whoever is quicker than the list waits for it, unless what they typed is a name. */
function open() { if (!was) return; going = !enter && !book && !!asked; if (!going) (enter ?? document.querySelector(".field:not([hidden]) .list li:not([hidden]) a"))?.click(); }
// whoever types halfway down the page is taken to the first result, which would otherwise be out of sight above
const top = () => { const el = first?.closest(".field") ?? [...parts.map((p) => p.el), none].find((el) => !el.hidden), d = el && el.getBoundingClientRect().top - box.closest(".find").getBoundingClientRect().bottom; if (d < 0) scrollBy({ top: d, behavior: "instant" }); };
let later = 0; box.disabled = false; /* until now nothing would have come of typing there */ box.addEventListener("focus", fetchIt); box.addEventListener("input", () => { going = false; fetchIt(); run(); top(); clearTimeout(later); later = setTimeout(() => box.value.trim() && top(), 350); }); /* an iPhone moves the page once more for its keyboard */ box.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); if (e.key === "Escape") { going = false; box.value = ""; run(); } });
if (location.hash.length > 1) { const it = bands.find((b) => b.row.dataset.slug === location.hash.slice(1)); if (it) { it.d.open = true; it.row.scrollIntoView({ block: "center" }); } }
