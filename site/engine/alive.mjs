// A picture of a drawing comes alive under the pointer: it plays on from the still, and settles back when the pointer leaves.
import { Stage } from "./stage.mjs";
import { clamp } from "./math.mjs";

let one = null; // only one at a time
export async function wake(a) {
  if (one?.a === a) return void (one.leaving = false);
  one?.leave(); const im = a.querySelector("img"); if (!im) return;
  const me = (one = { a, leaving: false, leave() { me.leaving = true; } }), done = () => { me.canvas?.remove(); if (one === me) one = null; a.removeEventListener("pointerleave", me.leave); a.removeEventListener("blur", me.leave); };
  a.addEventListener("pointerleave", me.leave); a.addEventListener("blur", me.leave);
  const { study, look } = await (globalThis.bring ?? ((u) => import(u)))(a.dataset.live).catch(() => ({})); if (me.leaving || !study) return done();
  // exactly the still picture: a cover is drawn as a tall page, everything else as a square
  const cover = im.width / im.height < 0.9, W = cover ? 480 : 450, H = cover ? 600 : 450, box = im.getBoundingClientRect(), film = !!study.flow;
  const c = (me.canvas = document.createElement("canvas")), st = new Stage(c, study, look, { thumb: !cover }); c.className = "alive"; c.setAttribute("aria-hidden", "true");
  st.resize(W, H, H, clamp((Math.max(box.width, box.height) * (devicePixelRatio || 1)) / H, 1, 6), cover);
  const all = st.poses, last = all.length - 1 - (all.at(-1).kind === "play" ? 1 : 0), from = clamp((cover ? study.cover : study.thumb) ?? 0, 0, all.length - 1), clock = (study.still ?? 0) + (study.live ? from * 0.7 : 0);
  // on to the end, back to the start, and round again. A field shows only its first steps
  const top = film ? Math.min(last, from + 2) : last, low = film ? from : Math.min(from, 1), stops = [from]; for (let i = Math.floor(from) + 1; i <= top; i++) stops.push(i); for (let i = top - 1; i >= low; i--) stops.push(i); if (from > low) for (let i = low + 1; i < from; i++) stops.push(i);
  const pace = film ? 2.6 : 1.25, paint = () => { const p = all[Math.round(pos)], g = look[p.flood] ?? p.flood ?? look.ground; if (g !== me.ground) c.style.background = me.ground = g; };
  let pos = from, t0 = 0, then = 0, run = 0, w = 0; paint(); st.render(pos, clock, { still: true }); im.after(c); c.getBoundingClientRect(); c.classList.add("on");
  requestAnimationFrame(function tick(now) {
    if (!c.isConnected) return; t0 ||= now; const dt = Math.min(0.05, (now - (then || now)) / 1000); then = now;
    if (me.leaving) { pos += (from - pos) * (1 - Math.exp(-dt / 0.11)); w += dt; if (Math.abs(pos - from) < 0.01 || w > 0.7) { st.render(from, clock + (now - t0) / 1000); c.classList.remove("on"); return void setTimeout(done, 240); } }
    else { w = 0; run += dt / pace; const k = run % stops.length, i = Math.floor(k); const goal = stops[i] + (stops[(i + 1) % stops.length] - stops[i]) * (k - i); pos += (goal - pos) * (1 - Math.exp(-dt / 0.08)); }
    paint(); st.render(pos, clock + (now - t0) / 1000); requestAnimationFrame(tick);
  });
}
