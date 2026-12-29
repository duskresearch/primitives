// The books. The drawing on a cover comes alive under the pointer, and on a phone on the one or two books in the middle of the screen. It starts from the printed picture and settles back into it.
import { drawings } from "../live.mjs"; import { Stage } from "@engine/stage.mjs"; import { clamp } from "@engine/math.mjs";
const W = 480, H = 600, awake = new Map();
async function wake(book) {
  if (awake.has(book)) return void (awake.get(book).leaving = false); const me = { leaving: false }; awake.set(book, me);
  const { study, look } = await drawings[book.dataset.slug]().catch(() => ({})); if (me.leaving || !study) return void awake.delete(book);
  const c = document.createElement("canvas"), box = book.getBoundingClientRect(), st = new Stage(c, study, look); st.lenient = true; c.setAttribute("aria-hidden", "true"); st.resize(W, H, H, clamp(Math.max(box.width / W, box.height / H) * (devicePixelRatio || 1), 0.5, 6), true); // cut like the picture under it, with every pixel the screen has
  const all = st.poses, from = clamp(study.cover ?? 0, 0, all.length - 1), last = Math.min(all.length - 1, from + 2), stops = [from]; for (let i = Math.floor(from) + 1; i <= last; i++) stops.push(i); for (let i = last - 1; i > from; i--) stops.push(i);
  const clock = (study.still ?? 0) + (study.live ? from * 0.7 : 0), paint = () => { const p = all[Math.round(pos)], g = look[p.flood] ?? p.flood ?? look.ground; if (g !== me.ground) c.style.background = me.ground = g; }; let pos = from, t0 = 0, then = 0, run = 0, w = 0;
  paint(); st.render(pos, clock, { still: true }); book.querySelector("img").after(c); c.getBoundingClientRect(); c.classList.add("on");
  requestAnimationFrame(function tick(now) {
    if (!c.isConnected) return; t0 ||= now; const dt = Math.min(0.05, (now - (then || now)) / 1000); then = now;
    if (me.leaving) { pos += (from - pos) * (1 - Math.exp(-dt / 0.11)); w += dt; if (Math.abs(pos - from) < 0.01 || w > 0.7) { c.classList.remove("on"); return void setTimeout(() => { if (me.leaving) { c.remove(); awake.delete(book); } else { c.classList.add("on"); w = 0; requestAnimationFrame(tick); } }, 240); } }
    else { w = 0; run += dt / 2.6; const k = run % stops.length, i = Math.floor(k), goal = stops[i] + (stops[(i + 1) % stops.length] - stops[i]) * (k - i); pos += (goal - pos) * (1 - Math.exp(-dt / 0.08)); }
    paint(); st.render(pos, clock + (now - t0) / 1000); requestAnimationFrame(tick);
  });
}
const sleep = (book) => { const me = awake.get(book); if (me) me.leaving = true; };
/** still.matches: the reader wants less motion, or has pressed Pause. stop() and go() are for that button. */
export function shelf(still) {
  const books = [...document.querySelectorAll(".place .book")]; // not the one that is just flying to its place
  for (const b of books) { const on = () => !still.matches && wake(b), off = () => sleep(b); b.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && on()); b.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && off()); b.addEventListener("focus", () => b.matches(":focus-visible") && on()); b.addEventListener("blur", off); }
  const mid = new Set(), go = () => { if (!still.matches) [...mid].slice(0, 2).forEach(wake); }, both = { stop: () => { for (const b of awake.keys()) sleep(b); }, go }; if (!matchMedia("(hover: none)").matches) return both; let wait = 0;
  const see = new IntersectionObserver((list) => { for (const e of list) { e.isIntersecting ? mid.add(e.target) : mid.delete(e.target); if (!e.isIntersecting) sleep(e.target); } clearTimeout(wait); wait = setTimeout(go, 220); }, { rootMargin: "-47% 0px -47% 0px" }); for (const b of books) see.observe(b); return both; // books that fly past stay asleep
}
