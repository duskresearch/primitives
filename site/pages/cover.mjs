// The front page: an iris whose ring is engraved with every field. Turn it, and it opens on another one.
// Scrolling moves through the opening. The picture behind it is farther away, so it grows more slowly, and the shelf comes up between the two.
import { G } from "../engine/draw.mjs";
import { TAU, clamp, hash, lerp, mod, part, polar, rad, range, smooth } from "../engine/math.mjs";
import { inkOn, mix, shade } from "../engine/color.mjs";
import { leafPivot, leafShape } from "../engine/iris.mjs";
import { fontsReady } from "../engine/stage.mjs";
import { rest } from "../engine/rest.mjs";

const $ = (s) => document.querySelector(s);
/** `lost` is the page for addresses that lead nowhere: the iris stays shut until somebody turns the ring, or opens on the field the address began with. */
export function cover(fields, leaves, lost = false) {
  const box = $(".cover"), back = $(".cover .back"), canvas = $(".cover canvas"), ctx = canvas.getContext("2d"), words = $(".cover .hello"), go = $(".cover .now"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const n = fields.length, GROUND = "#11100d", BONE = "#e9e0ca", EDGE = "#15120d", RIM = 262, IN = 170, look = { dark: true, ink: "#efe6d2", edge: EDGE, shadow: "#000000" };
  const pics = fields.map(() => null), load = (i) => { i = mod(i, n); if (pics[i]) return pics[i]; const im = new Image(); im.decoding = "async"; im.src = fields[i].thumb; im.onload = () => { if (i === at) show(); wake(); }; return (pics[i] = im); };
  const show = () => { const im = load(at); back.style.background = fields[at].ground; if (im.complete && im.naturalWidth && back.firstElementChild !== im) { im.alt = ""; back.replaceChildren(im); } };
  let W, H, dpr, tall, low, most = 12, turn = 0, aim = 0, open = 1.4, want = 13.4, at = 0, p = 0, raf = 0, last = 0, nap = 0, grab = null, seen = true, spun = 0, still = false, shut = lost;

  function size() { const b = canvas.getBoundingClientRect(); W = b.width; H = b.height; dpr = Math.min(2, devicePixelRatio || 1); canvas.width = W * dpr; canvas.height = H * dpr; tall = W < H * 0.86; ctx.font = '620 100px "EB Garamond"'; most = 6100 / Math.max(...fields.map((f) => ctx.measureText(f.name).width)); low = words.querySelector("h1").getBoundingClientRect().top - b.top - 12; scrolled(); }
  // On a phone the whole height of the ring fits between the menu and the name, however much of the screen the browser takes
  const place = () => { const r0 = tall ? Math.min(W * 0.7, H * 0.4, (low - 46) / 2) : Math.min(H * 0.56, W * 0.35), k0 = r0 / RIM, c0 = tall ? [Math.max(W * 0.5, 30 + r0), clamp(H * 0.38, 46 + r0, Math.max(46 + r0, low - r0))] : [W * 0.955 - r0 * 0.66, H * 0.5], u = smooth(p), far = (Math.hypot(W, H) / 2 / 66) * 1.06; return { k: Math.exp(lerp(Math.log(k0), Math.log(Math.max(k0, far)), p ** 1.25)), c: [lerp(c0[0], W / 2, u), lerp(c0[1], H / 2, u)] }; };
  const scrolled = () => { const before = p, top = box.getBoundingClientRect().top; p = clamp(-top / (box.offsetHeight - innerHeight || 1)); words.style.opacity = 1 - part(p, 0, 0.3); words.style.visibility = p > 0.3 ? "hidden" : ""; canvas.style.visibility = p >= 1 ? "hidden" : ""; box.classList.toggle("through", p > 0.04); if (p < 1 || before < 1) wake(); }; // among the shelves nobody sees the ring
  // the angle of field i on the ring; the pointer sits at the left, where a name reads level
  const step = TAU / n, pointer = tall ? Math.PI : Math.PI;

  // the question under the title comes from the field that is showing
  const visit = Math.floor(Math.random() * 3); let hush = 0;
  function tell() { const A = fields[at].asks, [q, href] = A[visit % A.length], put = () => { go.href = href; go.textContent = q; go.style.opacity = 1; }; clearTimeout(hush); if (!go) return; if (calm.matches) return put(); go.style.opacity = 0; hush = setTimeout(put, 260); }
  // and it stays put while someone is reading or reaching for it
  const held = () => !!go?.matches(":hover, :focus-visible");
  if (lost) { const i = fields.findIndex((f) => location.pathname.startsWith(f.href + "/")); if (i >= 0) { at = i; aim = turn = -i * (TAU / n); shut = false; const why = $(".cover .why"), a = document.createElement("a"); a.href = fields[i].href + "#after"; a.textContent = `the ${fields[i].count} it has`; why.textContent = `${fields[i].name} has no such drawing. Here are `; why.append(a, "."); } }

  function draw(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const near = mod(Math.round(-aim / step), n);
    const gap = aim - turn, moving = Math.abs(gap) > 0.0008;
    turn = calm.matches ? aim : turn + gap * (1 - Math.exp(-dt * (grab ? 26 : 4.4)));
    // it closes while it turns, and opens again on the new field
    want = shut ? 0.9 : p > 0 ? lerp(13.4, 16, part(p, 0, 0.7)) : near === at && Math.abs(gap) < step * 0.12 ? 13.4 : 0.9;
    if (near !== at && open < 1.6) { at = near; show(); tell(); load(at + 1); }
    open = calm.matches ? want : open + (want - open) * (1 - Math.exp(-dt * (want < open ? 11 : 5.2)));
    if (calm.matches && near !== at) { at = near; show(); tell(); }
    paint();
    if (seen && p < 1 && (moving || Math.abs(open - want) > 0.004 || grab)) raf = requestAnimationFrame(draw);
    else if (seen && !calm.matches && !still && !pause.on && p < 0.02 && !nap) nap = setTimeout(() => { nap = 0; if (grab || p >= 0.02 || document.hidden) return; if (held()) return wake(); aim -= step * (spun ? 1 : 5); spun = 0; wake(); }, spun ? 9000 : 3600);
  }
  function paint() {
    const { k, c } = place(), px = 1 / k, side = lerp(172 * k, Math.max(W, H) * 1.04, p); // where the picture stands
    back.style.setProperty("--at", `${(c[0] - side / 2).toFixed(1)}px ${(c[1] - side / 2).toFixed(1)}px`); back.style.setProperty("--side", side.toFixed(1) + "px");
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * c[0], dpr * c[1]);
    const g = new G(ctx, { px, look, view: [-c[0] * px, -c[1] * px, (W - c[0]) * px, (H - c[1]) * px], thumb: false }), v = g.env.view, all = [[v[0] - 5, v[1] - 5], [v[2] + 5, v[1] - 5], [v[2] + 5, v[3] + 5], [v[0] - 5, v[3] + 5]], disc = (r, m = 180) => range(m, (i) => polar(r, (i / m) * TAU));
    // the shadow of the blades on whatever is behind them
    g.circle([0, 0], 106, { fill: g.radial([0, 0], 106, [[0.55, "#00000000"], [1, "#00000066"]]) });
    // the page around it
    g.poly([all, disc(RIM - 2)], { fill: GROUND, rule: "evenodd" });
    // twelve leaves, each the paper of a field
    const S = range(12, (i) => leafShape(i, clamp(open, 0.9, 16)));
    const hole = Math.min(...S.flat().map((q) => Math.hypot(q[0], q[1])));
    g.poly([disc(IN + 4), disc(hole + 3)], { fill: GROUND, rule: "evenodd" });
    g.with({ clip: disc(IN + 4) }, () => { for (let i = 0; i < 12; i++) {
      const col = leaves[i], piv = leafPivot(i), mid = polar(131, Math.atan2(piv[1], piv[0]) + 0.9);
      let fn = () => { g.poly(S[i], { fill: g.linear(polar(60, Math.atan2(mid[1], mid[0]), [0, 0]), polar(168, Math.atan2(mid[1], mid[0]), [0, 0]), [[0, shade(col, 0.12)], [0.6, col], [1, shade(col, -0.24)]]) }); const nx = S[(i + 1) % 12]; for (let w = 1.4; w < 17; w += 1.3) g.line([...nx, nx[0]], { stroke: "#1a0f06", thick: w, alpha: 0.026 }); g.poly(S[i], { stroke: EDGE, width: 1.1 }); };
      for (let j = 1; j <= 5; j++) { const q = S[(i + j) % 12], f0 = fn; fn = () => g.with({ clip: [all, q], rule: "evenodd" }, f0); }
      fn();
    } });
    // the ring, engraved
    g.poly([disc(RIM), disc(IN)], { fill: g.linear([-RIM, -RIM], [RIM, RIM], [[0, "#f3ecd9"], [0.5, BONE], [1, "#c9bea3"]]), rule: "evenodd" });
    for (const [r, w, a] of [[IN, 9, 0.07], [IN, 5, 0.1], [IN - 1, 2, 0.2]]) g.circle([0, 0], r, { stroke: "#2a1c0c", thick: w, alpha: a });
    g.circle([0, 0], RIM, { stroke: EDGE, width: 1.2 }).circle([0, 0], IN, { stroke: EDGE, width: 1.2 }).circle([0, 0], RIM - 6, { stroke: "#7d6d50", width: 0.8, alpha: 0.7 }).circle([0, 0], IN + 6, { stroke: "#7d6d50", width: 0.8, alpha: 0.7 });
    ctx.textBaseline = "middle"; ctx.textAlign = "left"; const type = clamp(10.8 / k, 10.4, most); // on a small ring the names are set larger, as far as the longest one lets them
    for (let i = 0; i < n; i++) {
      const a = pointer + i * step + turn, d = Math.abs(mod(a - pointer + Math.PI, TAU) - Math.PI), on = 1 - clamp(d / (step * 0.6));
      const q = polar(RIM - 6, a), t = polar(IN + 6, a); if (q[0] < v[0] - 100 && t[0] < v[0] - 100) continue;
      g.line([polar(RIM - 6, a + step / 2), polar(IN + 6, a + step / 2)], { stroke: "#7d6d50", width: 0.7, alpha: 0.55 });
      ctx.save(); ctx.rotate(a - Math.PI); ctx.fillStyle = mix("#6a5c45", "#1c150b", on); ctx.font = `${Math.round(lerp(500, 620, on))} ${type.toFixed(1)}px "EB Garamond"`; ctx.fillText(fields[i].name, -(RIM - 12), 0.4); ctx.restore();
      g.circle(polar(IN + 12, a), 2.5, { fill: fields[i].ground, stroke: EDGE, width: 0.7 });
    }
    // the mark it is read against
    const m = polar(RIM + 1, pointer); g.poly([[m[0] + 1, 0], [m[0] - 11, -5.5], [m[0] - 11, 5.5]], { fill: "#d9573a", stroke: EDGE, width: 1 });
  }
  const wake = () => { if (!raf && W) raf = requestAnimationFrame((t) => { last = t - 16; draw(t); }); }, hold = () => { clearTimeout(nap); nap = 0; };
  const pause = rest(document.querySelector(".halt"), () => { hold(); wake(); });
  // turning it by hand
  const ang = (e) => { const { c } = place(), b = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - c[1], e.clientX - b.left - c[0]); }, far = (e) => { const { c, k } = place(), b = canvas.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - c[0], e.clientY - b.top - c[1]) / k; };
  canvas.addEventListener("pointerdown", (e) => { if (p > 0.05 || e.button) return; const r = far(e); if (r > RIM + 14) return; shut = false; grab = { a: ang(e), from: aim, r, x: e.clientX, y: e.clientY, turning: false }; canvas.setPointerCapture(e.pointerId); hold(); wake(); });
  canvas.addEventListener("pointermove", (e) => { if (!grab) { const r = p > 0.05 ? 999 : far(e); canvas.style.cursor = r < RIM ? (r < 78 ? "pointer" : "grab") : ""; return; } const a = ang(e); if (!grab.turning) { if (grab.r < 78 || Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 8) return; grab.turning = true; grab.a = a; } let d = a - grab.a; d = mod(d + Math.PI, TAU) - Math.PI; grab.a = a; aim += d; spun = 1; wake(); });
  const drop = (e) => { if (!grab) return; const g0 = grab; grab = null; spun = 1; if (!g0.turning && e.type === "pointerup") { if (g0.r < 78) return void (location.href = fields[at].href); const a = ang(e), i = Math.round(mod(a - pointer - turn, TAU) / step); aim = turn + mod(-(i * step) - turn + Math.PI, TAU) - Math.PI; } aim = Math.round(aim / step) * step; wake(); };
  canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop);
  addEventListener("scroll", scrolled, { passive: true }); addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(box);
  load(at); show(); size(); fontsReady().then(() => { size(); document.documentElement.classList.add("ready"); setTimeout(() => load(5), 900); });
  globalThis.__cover = { set(o) { if (o.at != null) { at = o.at; aim = turn = -at * step; } if (o.open != null) open = want = o.open; if (o.p != null) p = o.p; still = true; hold(); load(at); show(); paint(); } };
}
