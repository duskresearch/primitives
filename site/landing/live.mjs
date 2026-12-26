// Any drawing of the site, alive in a canvas, always at the full resolution of the screen. It sleeps while nobody can see it.
import { Stage, fontsReady } from "@engine/stage.mjs"; import { drawings } from "@drawings";
export { drawings }; export const calm = matchMedia("(prefers-reduced-motion: reduce)");
/** pose: where in the story the drawing starts (0 is its title). thumb: the drawing alone, centered. draw(st, t, now) may render by itself; without it the drawing keeps its pose and its own clock. */
export async function live(canvas, address, { pose, thumb = false, tall, draw, rate = 1, max = 3 } = {}) {
  const { study, look } = await drawings[address](); await fontsReady; const st = new Stage(canvas, study, look, { thumb }); st.lenient = true; st.look = look;
  const me = { st, study, look, pose: pose ?? (thumb ? study.thumb : study.cover) ?? 0, on: false, dirty: true, stop: false, t: study.still ?? 0 };
  me.size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; st.resize(w, h, h, Math.min(devicePixelRatio || 1, max), tall ?? w < h * 0.86); me.dirty = true; me.wake(); };
  let raf = 0, then = 0; const frame = (now) => { raf = 0; if (!me.on || me.stop) return; const dt = Math.min(0.05, (now - (then || now)) / 1000); then = now; if (!calm.matches) me.t += dt * rate; if (draw) draw(st, me.t, now, me); else st.render(me.pose, me.t); me.dirty = false; if (!calm.matches && (draw || study.live)) me.wake(); };
  me.wake = () => { raf ||= requestAnimationFrame(frame); }; me.see = new IntersectionObserver(([e]) => { me.on = e.isIntersecting; then = 0; me.on && me.wake(); }, { rootMargin: "10%" }); me.see.observe(canvas); me.fit = new ResizeObserver(me.size); me.fit.observe(canvas); me.size();
  me.end = () => { me.stop = true; me.see.disconnect(); me.fit.disconnect(); }; return me;
}
